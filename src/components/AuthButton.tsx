"use client";
import { useState } from "react";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";

export default function AuthButton() {
  const user = useUser();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");

  if (!supabaseConfigured) return null;

  if (user) {
    return (
      <button
        onClick={() => getSupabase()!.auth.signOut()}
        className="rounded-full border border-white/60 px-4 py-1.5 text-sm text-white hover:bg-white/10"
      >
        Sign out
      </button>
    );
  }

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await getSupabase()!.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    setMsg(error ? error.message : "Check your email for the sign-in link.");
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="rounded-full bg-white px-4 py-1.5 text-sm font-medium text-teal-800 hover:bg-teal-50"
      >
        Family sign in
      </button>
      {open && (
        <form
          onSubmit={sendLink}
          className="absolute right-0 mt-2 w-72 rounded-xl bg-white p-4 text-slate-800 shadow-xl"
        >
          <p className="mb-2 text-sm">Sign in to edit or download.</p>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@email.com"
            className="mb-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button className="w-full rounded-lg bg-teal-600 py-2 text-sm font-medium text-white hover:bg-teal-700">
            Email me a link
          </button>
          {msg && <p className="mt-2 text-xs text-slate-600">{msg}</p>}
        </form>
      )}
    </div>
  );
}
