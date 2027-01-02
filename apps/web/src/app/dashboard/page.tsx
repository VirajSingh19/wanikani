"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "../../lib/supabase-browser";

const backendLinks = [
  {
    label: "Kanji list",
    href: "http://127.0.0.1:3000/api/v1/kanji",
    description: "Browse the JLPT N1–N5 kanji dataset.",
  },
  {
    label: "Kangxi radicals",
    href: "http://127.0.0.1:3000/api/v1/kanji/radicals",
    description: "Fetch all 214 traditional radicals with meanings.",
  },
  {
    label: "Backend health",
    href: "http://127.0.0.1:3000/health",
    description: "Check that the Express NLP API is running.",
  },
];

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let active = true;

    async function requireGoogleSession() {
      const supabase = getSupabaseBrowserClient();
      const { data, error: userError } = await supabase.auth.getUser();

      if (!active) return;

      if (userError || !data.user) {
        router.replace("/signin");
        return;
      }

      if (!data.user.email) {
        await supabase.auth.signOut();
        router.replace("/signin");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("name,onboarding_completed")
        .eq("id", data.user.id)
        .maybeSingle();

      if (!active) return;

      if (
        profileError ||
        !profile?.name?.trim() ||
        !profile.onboarding_completed
      ) {
        router.replace("/onboarding");
        return;
      }

      setUser(data.user);
    }

    void requireGoogleSession();

    return () => {
      active = false;
    };
  }, [router]);

  async function signOut() {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.replace("/signin");
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-slate-400">Verifying your session…</p>
      </main>
    );
  }

  const name =
    user.user_metadata.full_name ||
    user.user_metadata.name ||
    user.email ||
    "Learner";

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-6 py-12 sm:px-10">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-emerald-400">Google account verified</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-50">
            Welcome, {name}
          </h1>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-900"
        >
          Sign out
        </button>
      </header>

      <section className="mt-12 rounded-2xl border border-slate-800 bg-slate-950/80 p-8">
        <h2 className="text-xl font-semibold text-slate-100">
          Learning dashboard
        </h2>
        <p className="mt-3 leading-6 text-slate-400">
          Your Google-authenticated WaniKani dashboard is ready.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-sm font-medium uppercase tracking-widest text-slate-500">
          Backend endpoints
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {backendLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="group rounded-xl border border-slate-800/80 bg-slate-900/40 p-4 transition-colors hover:border-emerald-400/40 hover:bg-slate-900/70"
            >
              <span className="text-sm font-medium text-slate-200 group-hover:text-emerald-300">
                {link.label} →
              </span>
              <p className="mt-1.5 text-xs leading-5 text-slate-500">
                {link.description}
              </p>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
