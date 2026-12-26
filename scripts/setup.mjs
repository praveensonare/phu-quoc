#!/usr/bin/env node
// One-command setup:  SUPABASE_ACCESS_TOKEN=sbp_... [VERCEL_TOKEN=...] npm run setup
// Creates the Supabase project (if missing), applies the migration, configures auth,
// writes .env.local and (optionally) pushes the env vars to Vercel. Safe to re-run.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";

// Load tokens from a root .env file if present (real env vars take priority).
if (existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split("\n")) {
    const m = /^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
}

const PROJECT_NAME = process.env.SUPABASE_PROJECT_NAME ?? "phu-quoc-trip";
const REGION = process.env.SUPABASE_REGION ?? "ap-southeast-1";
const SITE_URL = process.env.SITE_URL ?? "https://trip-to-phu-quoc.vercel.app";
const VERCEL_PROJECT = process.env.VERCEL_PROJECT ?? "trip-to-phu-quoc";
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) {
  console.error("Missing SUPABASE_ACCESS_TOKEN (create one at https://supabase.com/dashboard/account/tokens).");
  process.exit(1);
}

const api = async (path, init = {}) => {
  const res = await fetch(`https://api.supabase.com${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${init.method ?? "GET"} ${path} -> ${res.status}: ${text}`);
  return text ? JSON.parse(text) : null;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const readEnv = () => (existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "");

// 1. Find or create the project
let projects = await api("/v1/projects");
let project = projects.find((p) => p.name === PROJECT_NAME);
let dbPass = /^SUPABASE_DB_PASSWORD=(.*)$/m.exec(readEnv())?.[1];
if (!project) {
  const orgs = await api("/v1/organizations");
  const org = orgs.find((o) => o.slug === process.env.SUPABASE_ORG_SLUG) ?? orgs[0];
  if (!org) throw new Error("No Supabase organization found on this account.");
  dbPass = randomBytes(18).toString("base64url");
  console.log(`Creating project "${PROJECT_NAME}" in ${org.name} (${REGION})...`);
  project = await api("/v1/projects", {
    method: "POST",
    body: JSON.stringify({ name: PROJECT_NAME, organization_slug: org.slug, db_pass: dbPass, region: REGION }),
  });
} else console.log(`Using existing project "${PROJECT_NAME}".`);
const ref = project.id ?? project.ref;

// 2. Wait until it is ready
for (let i = 0; i < 60; i++) {
  const p = await api(`/v1/projects/${ref}`);
  if (p.status === "ACTIVE_HEALTHY") break;
  if (i === 59) throw new Error(`Project not ready (status ${p.status}).`);
  process.stdout.write(".");
  await sleep(10000);
}
console.log("\nProject is ready.");

// 3. Apply migration once
const query = (q) => api(`/v1/projects/${ref}/database/query`, { method: "POST", body: JSON.stringify({ query: q }) });
// [file, SQL that returns true when the migration is already applied]
const migrations = [
  ["0001_trips_and_roles.sql", "select to_regclass('public.trips') is not null"],
  ["0002_stations_and_media.sql", "select to_regclass('public.stations') is not null"],
  ["0003_travellers.sql", "select to_regclass('public.travellers') is not null"],
  ["0004_station_details.sql", "select exists (select 1 from information_schema.columns where table_schema='public' and table_name='stations' and column_name='eta_date')"],
  ["0005_station_todos.sql", "select to_regclass('public.station_todos') is not null"],
  ["0006_transport.sql", "select exists (select 1 from information_schema.columns where table_schema='public' and table_name='stations' and column_name='transport')"],
  ["0007_todo_schedule.sql", "select exists (select 1 from information_schema.columns where table_schema='public' and table_name='station_todos' and column_name='due_date')"],
  ["0008_media_details.sql", "select exists (select 1 from information_schema.columns where table_schema='public' and table_name='station_media' and column_name='taken_date')"],
  ["0009_todo_itinerary.sql", "select exists (select 1 from information_schema.columns where table_schema='public' and table_name='station_todos' and column_name='logistics')"],
  ["0010_substations.sql", "select exists (select 1 from information_schema.columns where table_schema='public' and table_name='station_todos' and column_name='lat')"],
  ["0011_todo_icons.sql", "select exists (select 1 from information_schema.columns where table_schema='public' and table_name='station_todos' and column_name='icon_path')"],
  ["0012_more_trips.sql", "select exists (select 1 from public.trips where slug = 'merlion-raffles-place')"],
  ["0013_vivo_city.sql", "select exists (select 1 from public.trips where slug = 'vivo-city')"],
  ["0014_shared_travellers.sql", "select false"], // safe to re-run: only fills trips that have no travellers
  ["0015_trip_icons_and_delete.sql", "select exists (select 1 from information_schema.columns where table_schema='public' and table_name='trips' and column_name='icon_path')"],
  ["0016_bus.sql", "select exists (select 1 from pg_constraint where conname='stations_transport_check' and pg_get_constraintdef(oid) like '%bus%')"],
  ["0017_actual_times.sql", "select exists (select 1 from information_schema.columns where table_schema='public' and table_name='stations' and column_name='actual_date')"],
];
for (const [file, check] of migrations) {
  const [row] = await query(check);
  if (Object.values(row)[0]) console.log(`${file}: already applied.`);
  else {
    await query(readFileSync(`supabase/migrations/${file}`, "utf8"));
    console.log(`${file}: applied.`);
  }
}

// 4. Auth: site URL + redirect allow-list
await api(`/v1/projects/${ref}/config/auth`, {
  method: "PATCH",
  body: JSON.stringify({ site_url: SITE_URL, uri_allow_list: `${SITE_URL},http://localhost:3000` }),
});

// 5. Keys -> .env.local
const keys = await api(`/v1/projects/${ref}/api-keys`);
const anon = keys.find((k) => k.name === "anon")?.api_key;
if (!anon) throw new Error("anon key not found.");
const url = `https://${ref}.supabase.co`;
let env = `NEXT_PUBLIC_SUPABASE_URL=${url}\nNEXT_PUBLIC_SUPABASE_ANON_KEY=${anon}\n`;
if (dbPass) env += `SUPABASE_DB_PASSWORD=${dbPass}\n`;
writeFileSync(".env.local", env);
console.log("Wrote .env.local");

// 6. Vercel env vars (optional)
if (process.env.VERCEL_TOKEN) {
  const res = await fetch(`https://api.vercel.com/v10/projects/${VERCEL_PROJECT}/env?upsert=true`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.VERCEL_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(
      [["NEXT_PUBLIC_SUPABASE_URL", url], ["NEXT_PUBLIC_SUPABASE_ANON_KEY", anon]].map(([key, value]) => ({
        key, value, type: "plain", target: ["production", "preview", "development"],
      })),
    ),
  });
  console.log(res.ok ? "Vercel env vars set (redeploy to apply)." : `Vercel env failed: ${await res.text()}`);
} else console.log("Skipped Vercel env vars (no VERCEL_TOKEN).");

console.log("Done. Sign up as praveensonare007@gmail.com to become admin.");
