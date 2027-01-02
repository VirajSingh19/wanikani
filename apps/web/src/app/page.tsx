import Link from "next/link";

const stack = ["Next.js 16", "React 19", "Tailwind CSS 4", "vinext"];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-6 py-16 sm:px-10">
      <div className="animate-fade-up">
        <div className="flex justify-end">
          <Link
            href="/signin"
            className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-4 py-2 text-sm font-medium text-emerald-300 transition hover:bg-emerald-400/20"
          >
            Sign in
          </Link>
        </div>
        <span className="inline-flex items-center rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-medium tracking-wide text-emerald-300">
          Next.js App Router boilerplate
        </span>
        <h1 className="mt-6 max-w-2xl text-4xl font-semibold tracking-tight text-slate-50 sm:text-5xl">
          WaniKani Web
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg">
          A clean starting point for building the WaniKani frontend on top of
          the Japanese NLP API.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          {stack.map((item) => (
            <span
              key={item}
              className="rounded-md border border-slate-700/70 bg-slate-900/60 px-2.5 py-1 font-mono text-xs text-slate-300"
            >
              {item}
            </span>
          ))}
        </div>
      </div>

      <section className="cards-grid mt-12 grid gap-4">
        <article className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-5">
          <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
            Start editing
          </p>
          <h2 className="mt-2 text-lg font-medium text-slate-100">
            `src/app/page.tsx`
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Replace this starter screen with your WaniKani UI. Shared styles
            live in `src/app/globals.css`.
          </p>
        </article>
        <article className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-5">
          <p className="font-mono text-xs uppercase tracking-widest text-sky-400">
            Run locally
          </p>
          <h2 className="mt-2 font-mono text-lg font-medium text-slate-100">
            pnpm dev
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Starts the Next.js dev server on{" "}
            <span className="font-mono text-slate-300">
              http://localhost:3001
            </span>
            .
          </p>
        </article>
        <article className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-5">
          <p className="font-mono text-xs uppercase tracking-widest text-violet-400">
            Backend API
          </p>
          <h2 className="mt-2 font-mono text-lg font-medium text-slate-100">
            http://127.0.0.1:3000
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Start the Express backend from the workspace root with `pnpm
            start`.
          </p>
        </article>
      </section>

    </main>
  );
}
