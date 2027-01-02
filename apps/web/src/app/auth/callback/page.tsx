"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "../../../lib/supabase-browser";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function completeSignIn() {
      try {
        const supabase = getSupabaseBrowserClient();
        const code = new URL(window.location.href).searchParams.get("code");

        if (!code) {
          throw new Error("Google sign-in did not return an authorization code.");
        }

        const { error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);

        if (exchangeError) throw exchangeError;
        if (active) router.replace("/dashboard");
      } catch (callbackError) {
        if (!active) return;
        setError(
          callbackError instanceof Error
            ? callbackError.message
            : "Unable to complete sign-in.",
        );
      }
    }

    void completeSignIn();

    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <section className="text-center">
        <h1 className="text-2xl font-semibold text-slate-50">
          Completing sign-in…
        </h1>
        {error ? (
          <div className="mt-4">
            <p role="alert" className="text-sm text-rose-300">
              {error}
            </p>
            <button
              type="button"
              onClick={() => router.replace("/signin")}
              className="mt-4 rounded-lg bg-slate-800 px-4 py-2 text-sm text-slate-100"
            >
              Try again
            </button>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-400">
            Please wait while your Google account is verified.
          </p>
        )}
      </section>
    </main>
  );
}
