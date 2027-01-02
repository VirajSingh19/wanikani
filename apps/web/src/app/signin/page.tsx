"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "../../lib/supabase-browser";

type Status = "loading" | "ready" | "signed-in";

export default function SignInPage() {
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: sessionError } = await supabase.auth.getSession();

        if (!active) return;
        if (sessionError) {
          setError(sessionError.message);
          setStatus("ready");
          return;
        }
        setStatus(data.session ? "signed-in" : "ready");
      } catch (configurationError) {
        if (!active) return;
        setError(
          configurationError instanceof Error
            ? configurationError.message
            : "Unable to load authentication.",
        );
        setStatus("ready");
      }
    }

    void loadSession();

    return () => {
      active = false;
    };
  }, []);

  async function signInWithGoogle() {
    setError("");

    try {
      const supabase = getSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signInError) {
        setError(signInError.message);
      }
    } catch (configurationError) {
      setError(
        configurationError instanceof Error
          ? configurationError.message
          : "Unable to start Google sign-in.",
      );
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-950/80 p-8 shadow-2xl shadow-black/30">
        <Link
          href="/"
          className="text-sm font-medium text-emerald-400 hover:text-emerald-300"
        >
          ← Back to WaniKani
        </Link>

        <h1 className="mt-8 text-3xl font-semibold tracking-tight text-slate-50">
          Sign in
        </h1>
        <p className="mt-3 leading-6 text-slate-400">
          Continue with Google to access your learning account.
        </p>

        {status === "signed-in" ? (
          <div className="mt-8">
            <p className="text-sm text-emerald-300">
              You are already signed in.
            </p>
            <Link
              href="/dashboard"
              className="mt-4 inline-flex w-full items-center justify-center rounded-lg bg-emerald-500 px-4 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Open account
            </Link>
          </div>
        ) : (
          <button
            type="button"
            onClick={signInWithGoogle}
            disabled={status === "loading"}
            className="mt-8 flex w-full items-center justify-center gap-3 rounded-lg border border-slate-700 bg-white px-4 py-3 font-semibold text-slate-900 transition hover:bg-slate-100 disabled:cursor-wait disabled:opacity-60"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
              <path
                fill="#4285F4"
                d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.89-1.74 2.98-4.31 2.98-7.36Z"
              />
              <path
                fill="#34A853"
                d="M12 22c2.7 0 4.97-.9 6.62-2.41l-3.24-2.51c-.9.6-2.04.96-3.38.96-2.61 0-4.83-1.76-5.62-4.13H3.04v2.59A10 10 0 0 0 12 22Z"
              />
              <path
                fill="#FBBC05"
                d="M6.38 13.91A6.02 6.02 0 0 1 6.06 12c0-.66.11-1.31.32-1.91V7.5H3.04A10 10 0 0 0 2 12c0 1.61.38 3.14 1.04 4.5l3.34-2.59Z"
              />
              <path
                fill="#EA4335"
                d="M12 5.96c1.47 0 2.79.51 3.83 1.51l2.88-2.88C16.96 2.99 14.7 2 12 2a10 10 0 0 0-8.96 5.5l3.34 2.59C7.17 7.72 9.39 5.96 12 5.96Z"
              />
            </svg>
            Continue with Google
          </button>
        )}

        {error && (
          <p role="alert" className="mt-4 text-sm leading-5 text-rose-300">
            {error}
          </p>
        )}

        <p className="mt-6 text-xs leading-5 text-slate-500">
          Google sign-in is provided by Supabase. Your Google password is never
          shared with this application.
        </p>
      </section>
    </main>
  );
}
