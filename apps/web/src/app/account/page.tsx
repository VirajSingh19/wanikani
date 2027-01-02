"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "../../lib/supabase-browser";

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: userError } = await supabase.auth.getUser();

        if (userError) throw userError;
        if (!active) return;

        if (!data.user) {
          router.replace("/signin");
          return;
        }

        setUser(data.user);
      } catch (loadError) {
        if (!active) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Unable to load your account.",
        );
      }
    }

    void loadUser();

    return () => {
      active = false;
    };
  }, [router]);

  async function signOut() {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.replace("/signin");
  }

  const name =
    user?.user_metadata.full_name ||
    user?.user_metadata.name ||
    user?.email ||
    "Learner";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl items-center px-6 py-16">
      <section className="w-full rounded-2xl border border-slate-800 bg-slate-950/80 p-8">
        <h1 className="text-3xl font-semibold text-slate-50">Account</h1>

        {error ? (
          <p role="alert" className="mt-6 text-sm text-rose-300">
            {error}
          </p>
        ) : user ? (
          <div className="mt-6">
            <p className="text-lg text-slate-100">{name}</p>
            <p className="mt-1 text-sm text-slate-400">{user.email}</p>
            <p className="mt-4 text-xs uppercase tracking-widest text-emerald-400">
              Google sign-in verified
            </p>
            <button
              type="button"
              onClick={signOut}
              className="mt-8 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-900"
            >
              Sign out
            </button>
          </div>
        ) : (
          <p className="mt-6 text-sm text-slate-400">Loading your account…</p>
        )}
      </section>
    </main>
  );
}
