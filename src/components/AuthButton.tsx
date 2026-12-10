"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { useUser } from "@/lib/useUser";
import { useTrip } from "@/lib/useTrip";
import LoginModal from "./LoginModal";

export default function AuthButton() {
  const user = useUser();
  const { isAdmin } = useTrip();
  const [open, setOpen] = useState(false);
  const router = useRouter();

  if (user) {
    return (
      <div className="flex flex-wrap items-center justify-end gap-2 text-sm sm:gap-3">
        {isAdmin && <Link href="/builder" className="rounded-full bg-white/20 px-3 py-1.5 hover:bg-white/30">Build trip</Link>}
        {isAdmin && <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-semibold text-amber-950">Admin</span>}
        <span className="hidden sm:inline">{user.email}</span>
        <button
          onClick={async () => {
            await getSupabase()!.auth.signOut();
            router.push("/");
          }}
          className="rounded-full border border-white/60 px-3 py-1.5 hover:bg-white/10 sm:px-4"
        >
          Log out
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-full bg-white px-5 py-2 text-sm font-medium text-teal-800 hover:bg-teal-50"
      >
        Login
      </button>
      {open && <LoginModal onClose={() => setOpen(false)} />}
    </>
  );
}
