# 13. Configuration & environment

All paths relative to project root. Verified against actual files (branch `main`).

## 13.1 `next.config.js` (4 lines)

Full content — **empty config, no customization**:

```js
/** @type {import('next').NextConfig} */
const nextConfig = {}

module.exports = nextConfig
```

No rewrites, no `images` config, no `experimental` flags, no webpack tweaks.

## 13.2 `tsconfig.json` (28 lines)

Standard Next.js scaffold with two notable traits: `strict: true`, `allowJs: true`, and a path alias.

- `compilerOptions`: `target: es5`, `lib: ["dom","dom.iterable","esnext"]`, `allowJs: true`, `skipLibCheck: true`, **`strict: true`**, `forceConsistentCasingInFileNames: true`, `noEmit: true`, `esModuleInterop: true`, `module: esnext`, `moduleResolution: node`, `resolveJsonModule: true`, `isolatedModules: true`, `jsx: preserve`, `incremental: true`, `plugins: [{name: "next"}]`.
- **Path alias**: `"@*": ["./*"]` — so `@lib/...` ≙ `lib/...`, `@components/...` ≙ `components/...` (project-root-relative imports).
- `include`: `["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts", "pages/api/getCobbles.js", "pages/api/getCobble.js", "pages/api/editCobble.js", "pages/api/deleteCobble.js", "pages/api/addCobble.js", "pages/api/addCobble.js"]`
  - ⚠️ **`pages/api/addCobble.js` is listed twice** (last two entries) — harmless duplication. The other 4 API-route JS files are each listed once (required because `allowJs` + explicit inclusion of `.js` files).
- `exclude`: `["node_modules"]`.

## 13.3 Linting & formatting

- **`.eslintrc.json`** (3 lines), full content:

```json
{
  "extends": "next/core-web-vitals"
}
```

- **No Prettier config exists** — no `.prettierrc`, `.prettierrc.json`, `prettier.config.js`, or `.editorconfig` at root, and no `prettier` dependency in `package.json`. Formatting is unconfigured.

## 13.4 `postcss.config.js` (6 lines)

Full content:

```js
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

## 13.5 `tailwind.config.js` (31 lines)

Full content (detailed in Section 11):

```js
import {nextui} from "@nextui-org/react";

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './node_modules/@nextui-org/theme/dist/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    screens: {
      'xs': '420px',
      'sm': '540px',
      'md': '768px',
      'lg': '1024px',
    },
    extend: {
      borderRadius: {
        '2xl': '14px'
      },
      backdropBlur: {
        'sm': '3px',
      }
    },
  },
  darkMode: "class",
  plugins: [nextui({
    prefix: 'cobbles'
  })],
}
```

Notes: mixed `import`/`module.exports` syntax in one file (works — Next transpiles config files); custom `xs/sm/md/lg` screens; `darkMode: "class"` (root `<html className='dark'>` in `app/layout.tsx:22`); `nextui({prefix: 'cobbles'})` → all NextUI classes get the `cobbles-` prefix.

## 13.6 Environment variables (names only — values omitted)

`.env.local` (10 lines, 8 variables). No `.env.example` / `.env` committed.

| Var | Read by (verified via grep) | Purpose | Status |
|---|---|---|---|
| `MONGODB_URI` | `lib/mongodb.ts:3,7` | Atlas connection string for `MongoClient`; `mongodb.ts:3-5` **throws at module load** if missing (`Invalid/Missing environment variable: "MONGODB_URI"`). | ✅ Used |
| `COBBLES_API_URL` | **nowhere** | Presumably a self-referencing app base URL for API calls. | ❌ **Dead** — zero references in any source file (grep-verified) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | not by name in source; consumed by `@clerk/nextjs` SDK | Standard Clerk SDK var. `ClerkProvider` in `app/layout.tsx:21` passes **no explicit `publishableKey` prop**, so the SDK reads this var; also feeds client-side auth components/hooks. | ✅ Used (via SDK) |
| `CLERK_SECRET_KEY` | not by name in source; consumed by `@clerk/nextjs` SDK server-side | Standard Clerk SDK var for `authMiddleware` (`middleware.ts:6`) / server-side session verification. | ✅ Used (via SDK) |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URI` (`/sign-in`) | **nowhere** | Intended sign-in route. | ❌ **Dead** — not a standard SDK var, no code reference. The sign-in route is the App Router page `app/sign-in/[[...sign-in]]/page.tsx`, independent of this var. |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` (`/sign-up`) | **nowhere** | Intended sign-up route. | ❌ **Dead** — same as above (`app/sign-up/[[...sign-up]]/page.tsx`). |
| `NEXI_PUBLIC_CLERK_AFTER_SIGN_IN_URL` (`/`) | **nowhere** | Intended post-sign-in redirect. | ❌ **Dead** — ⚠️ **typo in the name: `NEXI` not `NEXT`**; would not be exposed to the client even if spelled correctly, and nothing reads it. |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL` (`/`) | **nowhere** | Intended post-sign-up redirect. | ❌ **Dead** — not read by the SDK or app code. |

Also: `process.env.NODE_ENV` is read in `lib/mongodb.ts:13` (dev-mode HMR-safe client caching) — standard, set by Next.js.

**Summary: 2 env vars actually consumed (1 by app code, 1 by SDK), 1 SDK-consumed, 5 dead** (`COBBLES_API_URL` + all 4 Clerk URI vars). Clerk auth flow routing is driven by the file-based routes in `app/`, not by env vars.

## 13.7 Deployment & CI

- **No `vercel.json`**, **no `.vercel/`** directory, **no `Dockerfile`**, **no `.github/`** (no CI workflows), **no `.gitlab-ci.yml`**, **no `.nvmrc`/`.node-version`** (Node version unpinned). Root listing verified.
- **`@vercel/analytics` `^1.3.1`** is in `package.json` and **is used**: `import { Analytics } from "@vercel/analytics/react"` in `app/layout.tsx:5`, rendered as `<Analytics />` in `app/layout.tsx:29` (inside `<body>`).
- Deployment is therefore a plain `next build` / `next start` (scripts in `package.json`: `dev`, `build`, `start`, `lint`); no containerized or CI pipeline in-repo.

## 13.8 `next-env.d.ts` (7 lines)

Auto-generated by Next.js ("This file should not be edited"). References `next`, `next/image-types/global`, `next/navigation-types/compat/navigation` types and `./.next/dev/types/routes.d.ts` (dev routes types).

## 13.9 `.gitignore` (35 lines)

Standard Next.js ignore file. Ignores: `node_modules`, `.pnp`/`.pnp.js`, `coverage`, `.next/`, `out/`, `build`, `.DS_Store`, `*.pem`, npm/yarn debug logs, **`.env*.local`** (so `.env.local` is not committed — its 8 vars live only locally / must be set in the host environment), `.vercel`, `*.tsbuildinfo`, and `next-env.d.ts`.
