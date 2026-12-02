# 1. Overview

**Cobbles** is a personal online code editor that doubles as a portfolio site (per `README.md`; live demo: https://cobbles.xyz/editor). Users pick a preset (React, p5.js, TypeScript, etc.), write code in a Sandpack-powered in-browser editor with a live preview, and — if signed in via Clerk — save the project ("cobble") to MongoDB. The saved collection is browsable at `/cairn` as a grid of live Sandpack preview cards with open/delete actions.

Routes (App Router, all in `app/`): `/` (animated "Bienvenue" hero via `TitleCursor`), `/editor` (blank editor), `/editor/[id]` (loads one saved cobble from Mongo server-side and mounts it in `SandEditorLoaded`), `/cairn` (collection), `/sign-in`, `/sign-up`, plus `not-found.tsx`.

Current state: a working personal project, small in scope (~55 text source files). Known broken / unfinished / dead areas:

- `pages/api/getCobble.js` reads database **`"sondages"`** while every other code path uses **`"cobble"`** — the route is broken (and unused: the `/editor/[id]` page calls `lib/getCobble.ts` directly, which uses `"cobble"`).
- `pages/api/getCobble.js`, `pages/api/getCobbles.js`, `pages/api/deleteCobble.js` are **dead** — no client fetches them; the app uses `lib/` helpers (direct in server components, `"use server"` action for delete).
- `app/layoutWorkaround.tsx` is a near-duplicate root layout that is **not wired in** (App Router only uses `app/layout.tsx`); its framer-motion transition stack (`app/ClientLayout.tsx`, `components/PageTransition.tsx`, `components/FrozenRouter.tsx`) is dead — `template.tsx` imports `PageTransition` but never renders it. The active page transition is the CSS-based `TransitionLink` (adds `.page-transition` to `#container` before `router.push`).
- Dead code: `components/FileTabs.tsx`, `constants/languageOptions.ts`, `hooks/useKeyPress.ts` (no importers).
- Portfolio assets in `public/img/pf/` (47 images) are **referenced by no source file** — the "portfolio" half is not built out in code; home is only the title hero.
- `presets/` root directory contains 5 **empty** subdirectories (`@react-three`, `framer-motion`, `html-css-js`, `p5`, `styled-components`) — leftover scaffolding.
- Minor: `lib/getCobbles.ts` has the directive typo `"use sever"` (not `"use server"`, so it's an inert string); `tsconfig.json` lists `pages/api/addCobble.js` twice in `include`; `.env.local` has a typo'd var `NEXI_PUBLIC_CLERK_AFTER_SIGN_IN_URL` (`NEXI` not `NEXT`); `COBBLES_API_URL` env var is unused in code. No tests, no CI, no Node version pin (no `.nvmrc`, no `engines` field).

# 2. Tech stack

Exact versions from `package.json` (ranges as declared):

| Area | Package | Version |
|---|---|---|
| Framework | `next` | `^14.1.0` (App Router; note `app/layout.tsx` metadata still says "NextJS 13") |
| UI runtime | `react`, `react-dom` | `^18.2.0` |
| In-browser editor | `@codesandbox/sandpack-react` | `^2.0.22` |
| Editor themes | `@codesandbox/sandpack-themes` | `^2.0.21` (only `nightOwl` used) |
| Components | `@nextui-org/react` | `^2.1.13` (Tailwind plugin with prefix `cobbles`; **zero** `@heroui` imports — pre-rename) |
| Styling | `tailwindcss` / `postcss` / `autoprefixer` | `^3.4.3` / `^8.4.30` / `10.4.15` |
| Auth | `@clerk/nextjs` | `^4.29.6` |
| Clerk theming | `@clerk/themes` | `^1.7.9` (`dark` baseTheme in both layouts) |
| Database | `mongodb` (official driver) | `^6.1.0` — **no ORM** |
| Animation | `framer-motion` | `^10.16.4` |
| Analytics | `@vercel/analytics` | `^1.3.1` (`<Analytics />` in `app/layout.tsx`) |
| Language | `typescript` | `5.2.2` (exact) |
| Dev: types | `@types/node`, `@types/react`, `@types/react-dom` | `20.5.9`, `^18.2.21`, `^18.2.7` |
| Dev: lint | `eslint`, `eslint-config-next` | `8.48.0`, `^14.1.0` (config: `next/core-web-vitals`) |

- **Node version: not specified** — no `.nvmrc`, no `engines` field in `package.json`.
- **TS/JS split (verified)**: TypeScript (`.ts`/`.tsx`) for `app/`, `components/`, `lib/`, `hooks/`, `constants/`, `middleware.ts`; plain JavaScript for `pages/api/*.js` (all 5) and the config files (`next.config.js`, `tailwind.config.js`, `postcss.config.js`). `tsconfig.json`: `strict: true`, `allowJs: true`, `noEmit`, path alias `"@*" → ["./*"]`, and an `include` array that explicitly lists the 5 API `.js` files (`pages/api/addCobble.js` appears twice).
- Scripts: `dev` (`next dev`), `build` (`next build`), `start` (`next start`), `lint` (`next lint`). **No test script.**

# 3. Project structure

Annotated tree (2–3 levels; deeper for `app/`, `pages/`, `components/`, `lib/`, `constants/`, `hooks/`):

```
cobble2/
├── app/                          # Next.js App Router (all routes)
│   ├── layout.tsx                # ACTIVE root layout: ClerkProvider(dark) > html.dark > Inter font > Providers(NextUI) > children + <Analytics/>
│   ├── layoutWorkaround.tsx      # DEAD near-duplicate root layout (adds Navigation + gradient bar + ClientLayout); not used by App Router
│   ├── template.tsx              # Per-route template: <Navigation/> + <div id="container">; imports PageTransition but does NOT render it
│   ├── ClientLayout.tsx          # DEAD: framer-motion AnimatePresence transitions (only referenced by layoutWorkaround)
│   ├── providers.tsx             # 'use client' NextUIProvider wrapper
│   ├── globals.css               # Tailwind directives, black background, .alert-error/.alert-success, .page-transition CSS
│   ├── page.tsx                  # Home: <TitleCursor title="Bienvenue" /> hero only
│   ├── not-found.tsx             # 404 (`runtime = 'edge'`)
│   ├── cairn/page.tsx            # Async server component: getCobbles() → <CobbleList/> (or "no cobble thrown yet...")
│   ├── editor/page.tsx           # <SandEditor /> (blank editor)
│   ├── editor/[id]/page.tsx      # Async server component: getCobble(id) → <SandEditorLoaded cobble={...}/>
│   ├── sign-in/[[...sign-in]]/page.tsx   # Clerk <SignIn />
│   ├── sign-up/[[...sign-up]]/page.tsx   # Clerk <SignUp />
│   └── favicon.ico               # binary
├── pages/api/                    # Legacy Pages Router API routes, plain JS, all hit db "cobble" collection "cobbles"
│   ├── addCobble.js              # POST insertOne — USED (fetched by SandEditor.tsx)
│   ├── editCobble.js             # POST ?id= updateOne — USED (fetched by SandEditorLoaded.tsx)
│   ├── getCobble.js              # GET ?id= — BROKEN (reads db "sondages") and UNUSED
│   ├── getCobbles.js             # GET limit 20 — UNUSED (app uses lib/getCobbles.ts)
│   └── deleteCobble.js           # DELETE ?id= — UNUSED (app uses lib/deleteCobble.ts server action)
├── components/                   # 12 .tsx files, all client UI (no subdirs)
│   ├── SandEditor.tsx            # 356 lines: NEW-cobble editor. SandpackProvider(files/theme/template from presets) + inner SandLayout: title Input, save→/api/addCobble (Clerk-gated), add/delete file, PresetDropdown, ResizablePanel-wrapped SandpackCodeEditor, SandpackPreview, Loader, AlertMessage
│   ├── SandEditorLoaded.tsx      # 367 lines: SAVED-cobble editor (same layout, save→/api/editCobble?id=). Exports `Cobble`/`CobbleServer` types used app-wide
│   ├── SandPreview.tsx           # Read-only SandpackProvider+SandpackPreview card (used by CobbleList)
│   ├── CobbleList.tsx            # /cairn grid: NextUI Card per cobble, preset Chip, open link → /editor/{_id}, delete Button → lib/deleteCobble server action (signed-in users only)
│   ├── Navigation.tsx            # NextUI Navbar: Home/Editor/Collection (TransitionLink) + Clerk UserButton
│   ├── PresetDropdown.tsx        # NextUI Dropdown over constants/presets keys; exports `Preset` type
│   ├── ResizablePanel.tsx        # framer-motion drag handle resizing panel width (min/max clamped, dblclick resets)
│   ├── TitleCursor.tsx           # Home hero: repeated title with mouse-parallax (useMouse) + flow animation
│   ├── AlertMessage.tsx          # framer-motion animated toast; .alert-error/.alert-success CSS classes
│   ├── Loader.tsx                # CSS-keyframe loading dot (styled-jsx)
│   ├── FileTabs.tsx              # DEAD: NextUI Tabs wrapper, no importers
│   ├── FrozenRouter.tsx          # Freezes Next LayoutRouterContext; only used by PageTransition/ClientLayout
│   ├── PageTransition.tsx        # framer-motion AnimatePresence transitions; imported by template.tsx but not rendered (dead)
│   └── TransitionLink.tsx        # ACTIVE transition mechanism: adds .page-transition to #container, waits 250 ms, router.push
├── constants/
│   ├── presets.ts                # 13 active presets (react, react-ts, styled-components[-ts], framer-motion[-ts], @react-three[-ts], p5.js, typescript, html-css-js): {template, dependencies, externalResources, files}; next/next-ts/html-css commented out
│   ├── presetFiles.ts            # 1888 lines: Sandpack file bundles per preset (14 keys, incl. unused next/next-ts)
│   └── languageOptions.ts        # DEAD: CodePen-style language list, no importers
├── hooks/
│   ├── useMouse.ts               # mouse + element-relative position (TitleCursor)
│   ├── useWindowSize.ts          # window size (SandEditor/SandEditorLoaded)
│   ├── useDocumentClientSize.ts  # document size (SandEditor/SandEditorLoaded/ResizablePanel)
│   └── useKeyPress.ts            # DEAD: no importers
├── lib/                          # TS, MongoDB access (raw driver, no ORM), db "cobble"
│   ├── mongodb.ts                # MongoClient singleton, HMR-aware global cache; throws if MONGODB_URI missing
│   ├── getCobble.ts              # findOne by ObjectId — used by app/editor/[id]/page.tsx
│   ├── getCobbles.ts             # find limit 20 — used by app/cairn/page.tsx; typo "use sever" (inert string)
│   └── deleteCobble.ts           # "use server" action: deleteOne + revalidatePath('/cairn'); called from CobbleList
├── presets/                      # 5 EMPTY dirs (@react-three, framer-motion, html-css-js, p5, styled-components) — leftover scaffolding
├── public/
│   ├── img/pf/                   # Portfolio assets ONLY (no source references): icon/ (4), weather/ (4), work/ (39: oldportfo/, rdlc/, scan-*, salon-*, artwork-*)
│   ├── next.svg, vercel.svg      # scaffold SVGs
├── middleware.ts                 # Clerk authMiddleware; publicRoutes: /, /cairn, /editor, /editor/:id
├── next.config.js                # empty config
├── tailwind.config.js            # darkMode "class", nextui plugin prefix "cobbles", screens xs 420 / sm 540 / md 768 / lg 1024
├── tsconfig.json                 # strict, allowJs, "@*" alias, includes 5 API .js files (addCobble.js listed twice)
├── postcss.config.js             # tailwindcss + autoprefixer
├── .eslintrc.json                # extends next/core-web-vitals
├── package.json / package-lock.json
├── .env.local                    # MONGODB_URI, COBBLES_API_URL (unused in code), Clerk keys/URIs (typo: NEXI_PUBLIC_CLERK_AFTER_SIGN_IN_URL)
├── README.md                     # 12 lines: description + demo link + stack
└── PLAN.md                       # context.md build plan (this job)
```

Notes for later sections:

- **Two persistence paths coexist**: legacy Pages Router API routes (`pages/api/`) for add/edit (fetched client-side), and RSC `lib/` helpers (direct calls from server components; `"use server"` action for delete). Any new persistence work should account for both.
- `SandEditor.tsx` and `SandEditorLoaded.tsx` are large near-duplicates (~90% shared `SandLayout` markup/logic); the loaded variant adds `cobble` prop handling and exports the shared `Cobble`/`CobbleServer` types that `SandPreview.tsx`, `CobbleList.tsx`, and both `cairn`/`editor` pages import from it.
- `Cobble` document shape (from save calls + `lib/`): `{ title: string, preset: Preset, files: SandpackFiles, activeFile?: string, resizeValue: number }` (+ `_id` from Mongo).
- Persistence/CRUD detail is Section 7a; auth wiring is Section 8; routing/middleware is Section 4 — this part only establishes structure.
