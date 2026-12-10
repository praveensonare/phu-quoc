"use client";
import { useState } from "react";
import Modal from "./Modal";
import { getSupabase } from "@/lib/supabase";

export default function LoginModal({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const sb = getSupabase();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!sb) return setMsg("Supabase is not configured yet.");
    if (mode === "up" && password !== confirm) return setMsg("Passwords do not match.");
    setBusy(true);
    setMsg("");
    if (mode === "in") {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) setMsg(error.message);
      else onClose();
    } else {
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) setMsg(error.message);
      else if (data.session) onClose();
      else setMsg("Account created. Check your email to confirm, then log in.");
    }
    setBusy(false);
  }

  const input = "mb-3 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base sm:text-sm";
  return (
    <Modal title={mode === "in" ? "Log in" : "Create account"} onClose={onClose}>
      <form onSubmit={submit}>
        <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        <input type="password" required minLength={6} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
        {mode === "up" && (
          <input type="password" required minLength={6} placeholder="Confirm password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} />
        )}
        <button disabled={busy} className="w-full rounded-lg bg-teal-600 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60">
          {busy ? "Please wait…" : mode === "in" ? "Log in" : "Sign up"}
        </button>
        {msg && <p className="mt-3 text-sm text-slate-600">{msg}</p>}
      </form>
      <button
        onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); setConfirm(""); }}
        className="mt-4 text-sm text-teal-700 hover:underline"
      >
        {mode === "in" ? "New here? Create an account" : "Already have an account? Log in"}
      </button>
    </Modal>
  );
}
