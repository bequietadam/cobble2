# 15. Build, run, test

All paths relative to project root. Verified against actual files (branch `main`); cross-references cite other parts of this context build (e.g. "refs 13.6").

## 15.1 Install

- **Package manager: npm.** `package-lock.json` is present at root (313 KB); no `yarn.lock` or `pnpm-lock.yaml` exists (verified by root `ls`) — npm is the only supported manager. Prefer `npm ci` (installs exactly what the lockfile pins); `npm install` is acceptable locally but can drift the tree — which is exactly what happened to this checkout (see §15.5).
- **Node version is UNPINNED**: no `.nvmrc`, no `.node-version`, and no `engines` field in `package.json` (verified by root `ls` and reading `package.json`). `@types/node` is pinned at `20.5.9` in devDependencies, hinting at the author's local Node era, but nothing enforces a runtime version.
- **Next.js 14.1 requirement**: `next` is declared as `^14.1.0`; Next 14.1 requires Node.js **>= 18.17.0**. Any Node in 18.17+ / 20+ satisfies it.
- No `.env` / `.env.example` committed, and `.env*.local` is git-ignored (refs 13.6, 13.9) — a fresh checkout must create `.env.local` itself.

## 15.2 Environment setup

`.env.local` (10 lines, 8 vars; names only — values never reported here):

| Status | Var |
|---|---|
| **Required** | `MONGODB_URI` |
| **Required** | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` |
| **Required** | `CLERK_SECRET_KEY` |
| Dead | `COBBLES_API_URL` |
| Dead | `NEXT_PUBLIC_CLERK_SIGN_IN_URI` |
| Dead | `NEXT_PUBLIC_CLERK_SIGN_UP_URL` |
| Dead | `NEXI_PUBLIC_CLERK_AFTER_SIGN_IN_URL` (⚠️ typo: `NEXI`, not `NEXT`) |
| Dead | `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL` |

- **Required for a working app** (refs 13.6): `MONGODB_URI` — `lib/mongodb.ts` **throws at module load** if missing, so the app crashes before rendering; the two Clerk keys — consumed by the `@clerk/nextjs` SDK (ClerkProvider passes no explicit key props, so the SDK reads the env vars; `authMiddleware` in `middleware.ts` needs the secret key server-side).
- **Dead (5)**: `COBBLES_API_URL` + all 4 Clerk URI vars — zero references in any source file (grep-verified, refs 13.6). Auth routing is driven by file-based routes in `app/`, not by these vars.
- **Format note**: plain `KEY=value` lines, blank lines separating the Mongo / API / Clerk groups; some values double-quoted, some bare. Only the 3 live vars are strictly needed; the 5 dead ones are inert leftovers (safe to delete, would change nothing).
- The 3 live vars may equally be set as real environment variables on the host — Next.js reads `process.env` identically; the file is only the local-development convenience.

## 15.3 Scripts

`package.json` defines exactly four scripts (verified):

| Script | Command | What it does |
|---|---|---|
| `npm run dev` | `next dev` | Dev server with HMR on http://localhost:3000. |
| `npm run build` | `next build` | Production build → `.next/` (type-check + lint + compile). |
| `npm run start` | `next start` | Serves a prior production build on http://localhost:3000. |
| `npm run lint` | `next lint` | ESLint with the `next/core-web-vitals` config. |

**No `test` script** — and no test tooling anywhere (no jest/vitest config, no `*.test.*` / `*.spec.*` files outside `node_modules/`).

## 15.4 Lint & formatting

- **`.eslintrc.json`** (3 lines), full content:

```json
{
  "extends": "next/core-web-vitals"
}
```

  `next/core-web-vitals` = Next.js recommended rules plus core-web-vitals performance rules. No rule overrides, no `ignorePatterns` (Next's defaults apply).
- **No Prettier**: no `.prettierrc*`, `prettier.config.*`, or `.editorconfig` at root, and no `prettier` dependency in `package.json` (verified by `ls`/glob). Formatting is unconfigured.
- ESLint itself is pinned at `8.48.0` in devDependencies, with `eslint-config-next ^14.1.0` providing the `next/core-web-vitals` preset — versions match the `next ^14.1.0` major.

## 15.5 Build expectations

- **Static vs dynamic**: no static/dynamic configuration exists anywhere — no `dynamic` / `generateStaticParams` / `generateMetadata` / `revalidate` exports in `app/` (grep-verified), and `next.config.js` is an **empty config** (4 lines, no `output`/rewrites, refs 13.1). Pages that render MongoDB data at request time are therefore dynamic at runtime; the only cache interaction is `revalidatePath('/cairn')` in the delete server action (`lib/deleteCobble.ts:16`), which re-renders `/cairn` after a delete. The 5 legacy `pages/api/*.js` routes are inherently dynamic. No static export (`output: "export"`) is set.
- **⚠️ Known node_modules drift (refs 10 / §18)**: on-disk `node_modules` is out of sync with the lockfile — it contains a full `@heroui/*` 2.4.x set and **no `@nextui-org/` directory at all**, plus `framer-motion` 12.23.24, while `package-lock.json` pins `@nextui-org/react` 2.1.13 (zero `@heroui`) and `package.json` says `framer-motion ^10.16.4`.
- **Documented expectation (no build was executed for this section)**: a `next build` / `next dev` from the checked-out state is **EXPECTED TO FAIL** — `tailwind.config.js:1` (`import {nextui} from "@nextui-org/react"`) and the 8 app files importing `@nextui-org/react` (refs 00/10) cannot resolve the package because it is absent from `node_modules`.
- **What a clean install would fix**: `rm -rf node_modules && npm ci` reinstalls exactly the lockfile pins — restoring `@nextui-org/react` 2.1.13 and `framer-motion` 10.x — after which the build should proceed through type-check / lint / compile.
- A stale `.next/` directory (291 MB of build output) already exists in the checkout (refs 00) — it predates the node_modules drift and is not a reliable indicator of the current state; `npm run build` overwrites it.

## 15.6 Testing

**None exists.** No test script (refs 15.3), no test files (verified: zero `*.test.*` / `*.spec.*` / `jest.config.*` / `vitest.config.*` outside `node_modules/`), no CI (refs 13.7).

How one would add tests (suggestion, not implemented): install `vitest` (fast, ESM-native, honors the existing `@*` tsconfig path alias via `resolve.alias`) with `@vitejs/plugin-react` for component tests; for the 5 legacy API routes, either `jest` + `supertest` against the dev server, or migrate the routes to App Router route handlers first (refs 05) so they can be unit-tested as plain functions with `mongodb` mocked. Start with `lib/mongodb.ts` (connection caching) and the `lib/` CRUD helpers — the API routes are thin wrappers over them.

## 15.7 Running the app locally

1. **MongoDB required**: a running MongoDB — local `mongod` or an Atlas cluster — with its connection string in `MONGODB_URI` (refs 13.6). Missing it crashes the app at module load. The database name used by all live code paths is `cobble` (refs 07); the dead `pages/api/getCobble.js` reads `sondages` (refs 02) — do not name your DB after it.
2. **Clerk**: create an application in the Clerk dashboard, copy the two keys into `.env.local` — `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (pk_…) and `CLERK_SECRET_KEY` (sk_…). The `ClerkProvider` reads them via the SDK (no props passed, refs 08).
3. **Install**: `npm ci` (mind the drift caveat in §15.5 — a fresh checkout installs cleanly).
4. **Run**: `npm run dev` → http://localhost:3000. Public routes: `/`, `/cairn`, `/editor`, `/editor/:id` (refs 04); everything else (incl. `/sign-in`, `/sign-up`) goes through Clerk middleware.
5. **Production**: `npm run build` then `npm run start` (same port 3000). No Dockerfile / `vercel.json` / CI in-repo (refs 13.7) — deployment is a plain `next start` on any Node host, or Vercel (`@vercel/analytics` is already wired into `app/layout.tsx`, refs 13.7).
6. **Port**: 3000 is the Next.js default for both dev and start; override with the `PORT` env var / `-p` flag if occupied — nothing in-repo pins it (no vercel.json, refs 13.7).
