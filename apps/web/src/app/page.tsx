const stack = ["Next.js 16", "React 19", "Tailwind CSS 4", "vinext"];

const initialLinks = [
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

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-6 py-16 sm:px-10">
      <div className="animate-fade-up">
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

      <section className="mt-10">
        <h2 className="text-sm font-medium uppercase tracking-widest text-slate-500">
          Backend endpoints
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {initialLinks.map((link) => (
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
