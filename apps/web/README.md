# WaniKani Web

Next.js (App Router) frontend boilerplate for WaniKani, based on the same
Next.js 16 + Tailwind CSS 4 + vinext/Cloudflare setup used by the Nishant app.

## Requirements

- Node.js 22+ (Node 24 recommended; `.nvmrc` pins 24)
- pnpm

## Development

Install dependencies from the workspace root:

```bash
pnpm install
```

Then start the web dev server from the workspace root:

```bash
pnpm web:dev
```

The app runs at **http://localhost:3001** so it does not conflict with the
backend API on port `3000`.

## Scripts

Run from `apps/web` or with `pnpm --filter @wanikani/web <script>`:

- `pnpm dev` — start the vinext/Vite dev server on port 3001
- `pnpm dev:next` — start the standard Next.js dev server on port 3001
- `pnpm build` — production build with vinext
- `pnpm build:next` — production build with Next.js
- `pnpm start` — preview the production build on port 3001
- `pnpm lint` — run ESLint
- `pnpm deploy` — deploy to Cloudflare Workers (requires Cloudflare auth)

## Structure

```text
apps/web/
├── src/
│   └── app/
│       ├── favicon.ico
│       ├── globals.css   # Tailwind CSS v4 + base theme
│       ├── layout.tsx    # Root layout, Geist fonts, metadata
│       └── page.tsx      # Starter page — edit this
├── public/_headers       # Cache headers for static assets
├── cloudflare.config.ts  # Cloudflare Worker config (vinext)
├── next.config.ts        # Next.js config
├── vite.config.ts        # vinext/Vite config
├── postcss.config.mjs
├── eslint.config.mjs
├── tsconfig.json
└── env.example
```

Copy `env.example` to `.env` if you need local environment variables:

```bash
cp env.example .env
```

The backend API runs at `http://127.0.0.1:3000` by default.
