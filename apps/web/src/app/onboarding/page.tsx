"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "../../lib/supabase-browser";

export default function OnboardingPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      const supabase = getSupabaseBrowserClient();
      const { data, error: userError } = await supabase.auth.getUser();

      if (!active) return;
      if (userError || !data.user) {
        router.replace("/signin");
        return;
      }

      if (!data.user.email) {
        setError("Google did not provide an email address.");
        return;
      }

      setEmail(data.user.email);
      setName(
        data.user.user_metadata.full_name ||
          data.user.user_metadata.name ||
          data.user.user_metadata.given_name ||
          "",
      );
    }

    void loadUser();

    return () => {
      active = false;
    };
  }, [router]);

  async function completeOnboarding(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Please enter your name.");
      return;
    }

    setSaving(true);

    try {
      const supabase = getSupabaseBrowserClient();
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        throw userError || new Error("Your session expired.");
      }

      const { error: profileError } = await supabase.from("profiles").upsert(
        {
          id: userData.user.id,
          email: userData.user.email,
          name: trimmedName,
          onboarding_completed: true,
        },
        { onConflict: "id" },
      );

      if (profileError) throw profileError;
      router.replace("/dashboard");
    } catch (saveError) {
      const message =
        saveError && typeof saveError === "object" && "message" in saveError
          ? String(saveError.message)
          : "Unable to complete onboarding.";
      setError(
        saveError instanceof Error ? saveError.message : message,
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-950/80 p-8">
        <h1 className="text-3xl font-semibold text-slate-50">
          Complete your profile
        </h1>
        <p className="mt-3 leading-6 text-slate-400">
          Google did not provide a usable profile name. Enter the name you want
          to use on WaniKani.
        </p>

        <form onSubmit={completeOnboarding} className="mt-8 space-y-5">
          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-slate-300"
            >
              Name
            </label>
            <input
              id="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              required
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-slate-100 outline-none focus:border-emerald-400"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-slate-300"
            >
              Email
            </label>
            <input
              id="email"
              value={email}
              readOnly
              className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2.5 text-slate-500"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-emerald-500 px-4 py-3 font-semibold text-slate-950 hover:bg-emerald-400 disabled:cursor-wait disabled:opacity-60"
          >
            {saving ? "Saving…" : "Continue"}
          </button>
        </form>
      </section>
    </main>
  );
}
