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
└── .plan/PLAN.md                       # context.md build plan (this job)
```

Notes for later sections:

- **Two persistence paths coexist**: legacy Pages Router API routes (`pages/api/`) for add/edit (fetched client-side), and RSC `lib/` helpers (direct calls from server components; `"use server"` action for delete). Any new persistence work should account for both.
- `SandEditor.tsx` and `SandEditorLoaded.tsx` are large near-duplicates (~90% shared `SandLayout` markup/logic); the loaded variant adds `cobble` prop handling and exports the shared `Cobble`/`CobbleServer` types that `SandPreview.tsx`, `CobbleList.tsx`, and both `cairn`/`editor` pages import from it.
- `Cobble` document shape (from save calls + `lib/`): `{ title: string, preset: Preset, files: SandpackFiles, activeFile?: string, resizeValue: number }` (+ `_id` from Mongo).
- Persistence/CRUD detail is Section 7a; auth wiring is Section 8; routing/middleware is Section 4 — this part only establishes structure.
# 4. Routing map

Mixed routing: **all page routes are App Router** (`app/`); **`pages/` contains ONLY 5 legacy Pages-Router API routes** (no page components, no `_app`/`_document`). No rewrites/redirects: `next.config.js` is an empty `const nextConfig = {}`.

## 4.1 App Router pages (`app/`)

| URL pattern | file path | server vs client | what it renders | data fetching method | auth requirements |
|---|---|---|---|---|---|
| `/` | `app/page.tsx` | Server (no `"use client"`) | `<TitleCursor title="Bienvenue" delayAnimation={2000} fixCap={3} length={8} />` (TitleCursor is a client component) | none | public (in `publicRoutes`); no gate in page |
| `/editor` | `app/editor/page.tsx` | Server | `<SandEditor />` (client; Sandpack preset editor) | none server-side (preset loaded client-side from `constants/presets.ts`) | public (in `publicRoutes`); `SandEditor.saveCobble` (line 73) gates on `isLoaded && user` — guests get "Sorry, guests cannot save projects" |
| `/editor/[id]` | `app/editor/[id]/page.tsx` | Server (`async` RSC) | `<SandEditorLoaded cobble={...} />` (client) | `await getCobble(params.id)` from `lib/getCobble.ts` → MongoDB `db("cobble").collection("cobbles").findOne({_id: new ObjectId(id)})`; result deep-copied via `JSON.parse(JSON.stringify(...))` and passed as `CobbleServer` prop | public (in `publicRoutes`; `/editor/:id`); no page-level gate; save in `SandEditorLoaded.saveCobble` (line 89) gated on `isLoaded && user` |
| `/cairn` | `app/cairn/page.tsx` | Server (`async` RSC) | `cobbles.length === 0` → `<p>no cobble thrown yet...</p>`; else `<CobbleList cobbles={...} />` (client) | `await getCobbles()` from `lib/getCobbles.ts` → MongoDB `db("cobble").collection("cobbles").find({}).limit(20).toArray()`; deep-copied to `CobbleServer[]` | public (in `publicRoutes`); no page-level gate; `CobbleList` renders the **delete** Button only when `isLoaded && user` (line 92); delete calls the `"use server"` action `lib/deleteCobble.ts` |
| `/sign-in/[[...sign-in]]` | `app/sign-in/[[...sign-in]]/page.tsx` | Server | `<SignIn />` (Clerk) in a centered flex div | none (Clerk SDK) | NOT in `publicRoutes` → technically protected, but harmless: the authMiddleware redirect target for unauthenticated users is the (default) sign-in URL `/sign-in` itself |
| `/sign-up/[[...sign-up]]` | `app/sign-up/[[...sign-up]]/page.tsx` | Server | `<SignUp />` (Clerk) in a centered flex div | none (Clerk SDK) | NOT in `publicRoutes` (same note as sign-in) |
| 404 (unmatched routes) | `app/not-found.tsx` | Server, `export const runtime = 'edge'` | `<h1>Sorry the page can't be found</h1>` | none | n/a |
| (all pages, under layout) | `app/template.tsx` | Server | `<Navigation />` (client) + `<div id="container" ...>{children}</div>` — `#container` is the element `TransitionLink`'s CSS page-transition targets | none | `Navigation` renders `<UserButton afterSignOutUrl='/' />` only when `isLoaded && user` |
| (root) | `app/layout.tsx` — **the active root layout** | Server | `ClerkProvider` (appearance `baseTheme: dark`) → `<html lang="en" class="dark h-full">` → body (Inter font) → `<Providers>` (`NextUIProvider`, client) → `{children}` + `<Analytics />` (`@vercel/analytics/react`); `metadata.title = 'Cobbles'` | none (ClerkProvider reads keys from the SDK, no explicit props) | `ClerkProvider` here (not in `layoutWorkaround.tsx`) is what makes auth work app-wide |
| (dead) | `app/layoutWorkaround.tsx` | Server module, **never used** | Near-duplicate root layout (`title: 'COBBLE2'`, gradient bar, `<Navigation />`, wraps children in dead `ClientLayout`) | none | Dead code — Next.js only picks up `layout.tsx` as the root layout; this filename is not recognized (confirmed per Subagent notes; file exists, 42 lines) |

Non-route files in `app/`: `app/ClientLayout.tsx` (client; framer-motion `AnimatePresence` wrapper around dead `FrozenRouter` — only imported by dead `layoutWorkaround.tsx`, so itself dead), `app/providers.tsx` (client, `NextUIProvider` wrapper — live, used by `layout.tsx`), `app/globals.css`, `app/favicon.ico`.

## 4.2 Legacy Pages-Router API routes (`pages/api/`)

All five are `export default async function (req, res)` API routes (no `export const config`), all talk to MongoDB via `lib/mongodb.ts` (`clientPromise`), collection `"cobbles"`. Callers verified by grep: only `SandEditor.tsx:76` (`/api/addCobble`) and `SandEditorLoaded.tsx:92` (`/api/editCobble?id=...`) are referenced anywhere.

| URL pattern | file path | server vs client | what it does | data fetching method | status |
|---|---|---|---|---|---|
| `/api/addCobble` | `pages/api/addCobble.js` | Server (Pages API) | POST: `JSON.parse(req.body)` → `insertOne({title, preset, files, activeFile, resizeValue})` → `res.json(cobble)` | direct MongoDB (`db("cobble")`) | **USED** — fetched client-side by `SandEditor.saveCobble` |
| `/api/editCobble` | `pages/api/editCobble.js` | Server (Pages API) | `{id}` from `req.query` → `updateOne({_id: new ObjectId(id)}, {$set: {title, preset, files, activeFile, resizeValue}})` → `res.json(cobble)` | direct MongoDB (`db("cobble")`) | **USED** — fetched client-side by `SandEditorLoaded.saveCobble` |
| `/api/getCobble` | `pages/api/getCobble.js` | Server (Pages API) | `{id}` from `req.query` → `findOne({_id: new ObjectId(id)})` | direct MongoDB — **BROKEN: uses `db("sondages")`** (all other routes use `"cobble"`) | **DEAD** — no caller (reads were moved to RSC + `lib/getCobble.ts`) |
| `/api/getCobbles` | `pages/api/getCobbles.js` | Server (Pages API) | `find({}).limit(20).toArray()` → `res.json(cobbles)` | direct MongoDB (`db("cobble")`) | **DEAD** — no caller (replaced by RSC + `lib/getCobbles.ts`) |
| `/api/deleteCobble` | `pages/api/deleteCobble.js` | Server (Pages API) | `{id}` from `req.query` → `deleteOne({_id: new ObjectId(id)})` → `res.json(cobble)` | direct MongoDB (`db("cobble")`) | **DEAD** — no caller (delete moved to `"use server"` action `lib/deleteCobble.ts`, called from `CobbleList`) |

## 4.3 `middleware.ts` (root, 17 lines)

Full contents, verified:

```ts
import { authMiddleware } from "@clerk/nextjs";

export default authMiddleware({
  publicRoutes: [
    '/',
    '/cairn',
    '/editor',
    '/editor/:id',
  ]
});

export const config = {
  matcher: ["/((?!.+\\.[\\w]+$|_next).*)", "/", "/(api|trpc)(.*)"],
};
```

- **Export**: `export default authMiddleware({...})` (Clerk Next.js `authMiddleware`) + `export const config.matcher`.
- **Public routes** (`publicRoutes`): `/`, `/cairn`, `/editor`, `/editor/:id`. Everything else is **protected** — i.e. `/sign-in/*`, `/sign-up/*` and all `/api/*` routes.
- **Matcher**: matches all routes except static files (paths ending in `.\w+`), `_next` assets, plus explicit `/` and `/(api|trpc)(.*)` entries (the trpc entry is vestigial — no trpc routes exist).
- **Effect**: on matched non-public routes, unauthenticated requests are redirected to the Clerk sign-in URL (default `/sign-in`, since `NEXT_PUBLIC_CLERK_SIGN_IN_URI` in `.env.local` is a dead var not consumed by the SDK — see §13); authenticated requests pass through and `auth()`/`useUser()` see the session. Because `/sign-in` itself is not public, the redirect target coincides with the sign-in page (no loop in practice, since the visitor lands on the sign-in UI). Note the mismatch: `/api/*` is protected by the middleware, yet the two live API routes (`addCobble`/`editCobble`) perform **no auth check of their own** — they are only *unreachable-unauthenticated* via the middleware; nothing stops a direct request with a valid session, and the API routes themselves never inspect `req.auth`/headers.

## 4.4 Mixed pages/app setup

- `pages/` contains **only** `pages/api/*.js` (5 files) — no page components, no `_app.js`/`_document.js`. All user-facing pages live in `app/`.
- The two persistence read paths are App-Router RSC (`lib/getCobble.ts`, `lib/getCobbles.ts` called from `app/editor/[id]/page.tsx`, `app/cairn/page.tsx`); writes go through the legacy API routes (create/edit) and the `"use server"` action (delete).
# 5. API routes

All 5 API routes are **legacy Pages Router** handlers in `pages/api/*.js` (plain JS, ESM). There are **no App Router route handlers**: `app/api/` does not exist (verified — zero files under `app/api/`).

## Summary table

| Route | File (lines) | Methods handled | Request shape | Response shape | DB read/write | Own auth check | Client caller (file:line) | Status |
|---|---|---|---|---|---|---|---|---|
| `/api/addCobble` | `pages/api/addCobble.js` (21) | any — no `req.method` check (called with POST) | JSON body `{title, preset, files, activeFile, resizeValue}` | insertOne result `{acknowledged, insertedId}` | **write**: `cobble`.`cobbles` `.insertOne` | none | `components/SandEditor.tsx:76` | **USED** |
| `/api/editCobble?id=<id>` | `pages/api/editCobble.js` (32) | any — no check (called with POST) | query `id` + JSON body (same 5 fields) | updateOne result `{acknowledged, matchedCount, modifiedCount}` | **write**: `cobble`.`cobbles` `.updateOne` `$set` all 5 fields | none | `components/SandEditorLoaded.tsx:92` | **USED** |
| `/api/getCobble?id=<id>` | `pages/api/getCobble.js` (19) | any | query `id` | document or `null` | **read** — from db `"sondages"` ⚠️ **BROKEN** (line 7) | none | — | **DEAD (broken + unused)** |
| `/api/getCobbles` | `pages/api/getCobbles.js` (14) | any | — | array of docs, `.limit(20)` | **read**: `cobble`.`cobbles` `.find({}).limit(20)` | none | — | **DEAD** |
| `/api/deleteCobble?id=<id>` | `pages/api/deleteCobble.js` (19) | any | query `id` | deleteOne result `{acknowledged, deletedCount}` | **write**: `cobble`.`cobbles` `.deleteOne` | none | — | **DEAD** |

Common shape of all 5: `export default async function name(req, res)` inside a try/catch that ends `console.error(e); throw new Error(e).message;` — note this throws a **string** (`.message`), not an `Error`; Next.js turns it into a 500.

**HTTP methods:** no handler inspects `req.method`, so every route answers GET/POST/PUT/DELETE identically. The two live ones are invoked with POST.

**Auth:** none of the handlers performs any auth or ownership check. Protection is solely the Clerk `authMiddleware` in `middleware.ts` — its matcher (line 16) includes `"/(api|trpc)(.*)"`, so every `/api/*` request requires a Clerk session. No user id is stored on cobble documents, so **any signed-in user can add/edit/delete any cobble**.

**MongoDB access:** all 5 import the shared client from `lib/mongodb.ts` (33 lines): module-scoped `MongoClient` promise; throws at module load if `MONGODB_URI` is missing (lines 3–5); in dev the promise is cached on `globalThis._mongoClientPromise` to survive HMR (lines 13–24). Collection is `cobbles` in db `cobble` — except `getCobble.js:7` which uses `client.db("sondages")` (typo; no other file references that db).

## addCobble.js — LIVE

`pages/api/addCobble.js`, full file (21 lines):

```js
import clientPromise from "../../lib/mongodb";

export default async function addCobble(req, res) {
  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    const { title, preset, files, activeFile, resizeValue } = JSON.parse(req.body);

    const cobble = await db.collection("cobbles").insertOne({
      title,
      preset,
      files,
      activeFile,
      resizeValue,
    });
    res.json(cobble);
  } catch (e) {
    console.error(e);
    throw new Error(e).message;
  }
};
```

Caller — `components/SandEditor.tsx:72-108` (`saveCobble` `useCallback`; fetch at line 76):

```tsx
let response = await fetch("/api/addCobble", {
  method: "POST",
  body: JSON.stringify({
    title,
    preset,
    files,
    activeFile,
    resizeValue,
  }),
  headers: {
    Accept: "application/json, text/plain, */*",
    "Description-Type": "application/json", // nonstandard header name; the server never reads it
  },
});
let savedCobble = await response.json();
```

Client-side guards (SandEditor.tsx:73, 99-107): requires non-empty `title` and a loaded Clerk `user` (else "Sorry, guests cannot save projects"). The server validates nothing.

## editCobble.js — LIVE

`pages/api/editCobble.js`, full file (32 lines):

```js
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";

export default async function editCobble(req, res) {
  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    const { id } = req.query;
    const { title, preset, files, activeFile, resizeValue } = JSON.parse(req.body);
    

    const cobble = await db.collection("cobbles").updateOne(
      {
        _id: new ObjectId(id),
      },
      {
        $set: {
          title: title,
          preset: preset,
          files: files,
          activeFile: activeFile,
          resizeValue: resizeValue,
        },
      }
    );

    res.json(cobble);
  } catch (e) {
    console.error(e);
    throw new Error(e).message;
  }
};
```

Caller — `components/SandEditorLoaded.tsx:88-124` (`saveCobble` `useCallback`; fetch at line 92):

```tsx
let response = await fetch("/api/editCobble?id=" + cobble._id, {
  method: "POST",
  body: JSON.stringify({
    title,
    preset,
    files,
    activeFile,
    resizeValue,
  }),
  headers: {
    Accept: "application/json, text/plain, */*",
    "Description-Type": "application/json",
  },
});
response = await response.json(); // note: reassigns the Response object to the parsed body
```

Same client-side guards as addCobble (title + logged-in user). No ownership check: `id` from the URL, not from the session.

## Dead routes

**getCobble.js (19 lines) — BROKEN + unused.** Reads `client.db("sondages")` at line 7 (every other route uses `"cobble"`), then `cobbles.findOne({_id: new ObjectId(req.query.id)})`, `res.json(cobble)`. No client code references `/api/getCobble` (only `.plan/PLAN.md` and `tsconfig.json` mention the file). The live read path is `lib/getCobble.ts` (19 lines, db `"cobble"`, `findOne`, returns the doc), called from RSC `app/editor/[id]/page.tsx:12`.

**getCobbles.js (14 lines) — unused.** `cobbles.find({}).limit(20).toArray()`, `res.json(cobbles)`. No client references to `/api/getCobbles`. Live read path: `lib/getCobbles.ts` (17 lines; same query; note inert `"use sever"` directive typo on line 1), called from RSC `app/cairn/page.tsx:9`.

**deleteCobble.js (19 lines) — unused.** `cobbles.deleteOne({_id: new ObjectId(req.query.id)})`, `res.json(cobble)`. No client references to `/api/deleteCobble`. Live delete path: `lib/deleteCobble.ts` (23 lines) — a `"use server"` action (line 1) that deletes then calls `revalidatePath('/cairn')` (line 16), invoked from `components/CobbleList.tsx:34` (import at line 9).

## The two-style inconsistency & migration notes

**Current split — three persistence paths, two router styles:**

| Operation | Path | Style |
|---|---|---|
| Write (add) | client `fetch` → `pages/api/addCobble.js` | Pages Router API route (JS), client-side |
| Write (edit) | client `fetch` → `pages/api/editCobble.js` | Pages Router API route (JS), client-side |
| Read (one) | RSC `app/editor/[id]/page.tsx:12` → `lib/getCobble.ts` | App Router + direct TS lib import |
| Read (list) | RSC `app/cairn/page.tsx:9` → `lib/getCobbles.ts` | App Router + direct TS lib import |
| Delete | `components/CobbleList.tsx:34` → `"use server"` action `lib/deleteCobble.ts` | App Router server action |

The app is App Router for all pages (`app/`), yet the two writes go through legacy `pages/api` fetched from client components. The 3 dead `pages/api` routes (getCobble/getCobbles/deleteCobble) are orphaned duplicates of the `lib/` helpers.

**What migrating the 5 `pages/api` routes to `app/api/*/route.ts` would involve:**

1. **File moves** — `pages/api/addCobble.js` → `app/api/addCobble/route.ts` (likewise for the other four); the `pages/` directory disappears.
2. **Handler signature** — `export default async function addCobble(req, res)` becomes `export async function POST(req: NextRequest)` (from `next/server`); `req.body` (a string) becomes `await req.json()`; `res.json(x)` becomes `return Response.json(x)` (or `NextResponse.json(x)`).
3. **Query params** — `req.query.id` becomes `req.nextUrl.searchParams.get("id")` for the current query-string style, or `ctx.params.id` in the `params` argument if the route is made dynamic (`app/api/editCobble/[id]/route.ts`); in Next 14 `params` is a plain object, not a Promise.
4. **Method handling** — `export async function POST` naturally restricts to POST; the current "answers any method" behavior is dropped (a behavior change, but an improvement — the only real callers POST).
5. **lib/ imports keep working** — `lib/*.ts` is already TypeScript with default exports; the JS routes import it via relative path (`import clientPromise from "../../lib/mongodb"`), so the TS routes would import the same modules (relative `../../../lib/mongodb` or the `@lib/mongodb` alias — `tsconfig.json` defines the `@*` alias). No interop problem: default-export ESM interop is identical. One housekeeping item: `tsconfig.json:26` explicitly lists all five `pages/api/*.js` files in `include` (with `pages/api/addCobble.js` **duplicated twice**); that list entry is dropped once the files move.
6. **Client call sites do NOT change** — `components/SandEditor.tsx:76` (`fetch("/api/addCobble", ...)`) and `components/SandEditorLoaded.tsx:92` (`fetch("/api/editCobble?id=" + cobble._id, ...)`) keep the exact same URLs; Pages Router and App Router both serve the same path for a route handler named `app/api/addCobble/route.ts`.
7. **Auth gap (unchanged by migration)** — route handlers would **still** need explicit `auth()` checks from `@clerk/nextjs` if ownership/session verification is wanted. The Clerk middleware currently protects `/api/*` via its matcher, but **the handlers themselves never verify the session, and never check ownership** (cobble docs carry no user id). Migrating to `app/api` keeps the middleware matcher covering `/api/*` only if the matcher is preserved; the handlers remain unverified either way.
# 6a. Editor architecture — presets, templates & preview

Scope: `constants/presets.ts` (107 lines, read fully), `constants/presetFiles.ts` (1888 lines, skimmed — head ~100 lines + tail ~50 lines + targeted middle reads and a grep of all top-level `const`/file keys; explicitly NOT reproduced in full), `components/SandPreview.tsx` (49 lines, read fully), plus `components/CobbleList.tsx` (usage check), `app/cairn/page.tsx` (route check), and the `Cobble`/`CobbleServer` type definitions in `components/SandEditorLoaded.tsx:26-35`.

---

## 1. `constants/presets.ts` (107 lines)

**Imports & type** (lines 1–11):

```ts
import { SandpackPredefinedTemplate } from '@codesandbox/sandpack-react/types';
import files from './presetFiles';

type Presets = {
  [key: string]: {
    template: SandpackPredefinedTemplate;
    dependencies: {};
    externalResources: string[];
    files: {} | null;
  }
}
```

- `template` is typed as Sandpack's `SandpackPredefinedTemplate` union; `files` may be `{}` **or `null`** (null is only used by the commented-out `next` entry).
- Default export is the `presets` object (line 107).

### Preset count — correction

The task brief and `.plan/PLAN.md` (Subagent notes, step 2) both say "**13** active presets", but the verified code contains **11 active** entries plus **3 commented-out** entries (`next`, `next-ts`, `html-css`) = 14 total. The brief's own key list enumerates exactly 11 names, matching the file. **Active count: 11.**

### Active presets (verified, lines 16–103)

| Key (exact) | `template` | `dependencies` | `externalResources` | `files` source |
|---|---|---|---|---|
| `react` | `"react"` | `{}` | `["https://cdn.tailwindcss.com"]` | `files['react']` |
| `react-ts` | `"react-ts"` | `{}` | `["https://cdn.tailwindcss.com"]` | `files['react-ts']` |
| `styled-components` | `"react"` | `{}` | `["https://cdn.tailwindcss.com"]` | `files['styled-components']` |
| `styled-components-ts` | `"react-ts"` | `{}` | `["https://cdn.tailwindcss.com"]` | `files['styled-components-ts']` |
| `framer-motion` | `"react"` | `{}` | `["https://cdn.tailwindcss.com"]` | `files['framer-motion']` |
| `framer-motion-ts` | `"react-ts"` | `{}` | `["https://cdn.tailwindcss.com"]` | `files['framer-motion-ts']` |
| `@react-three` | `"react"` | `{}` | `["https://cdn.tailwindcss.com"]` | `files['@react-three']` |
| `@react-three-ts` | `"react-ts"` | `{}` | `["https://cdn.tailwindcss.com"]` | `files['@react-three-ts']` |
| `p5.js` | `"static"` | `{}` | `[]` | `files['p5.js']` |
| `typescript` | `"vanilla-ts"` | `{}` | `[]` | `files['typescript']` |
| `html-css-js` | `"vanilla"` | `{}` | `["https://code.jquery.com/jquery-3.7.1.min.js"]` | `files['html-css-js']` |

Key observations:

- **All `dependencies` are empty objects.** No Sandpack dependency map is declared anywhere in `presets.ts`; packages are instead baked into each bundle's literal `/package.json` content string inside `presetFiles.ts` (e.g. `filesReact` declares `react ^18.0.0`, `react-dom ^18.0.0`, `react-scripts ^5.0.0` inside the JSON code string).
- **No preset declares a named dependency version** (e.g. no `framer-motion` or `@react-three/fiber` package entry) — those libraries are pulled in via the bundle's `package.json` strings / CDN `<script>` tags.
- Template mapping: the `-ts` variants use `"react-ts"`; `styled-components*`, `framer-motion*`, `@react-three*` all reuse `"react"`/`"react-ts"` (no dedicated Sandpack templates for those stacks); `p5.js` → `"static"`, `typescript` → `"vanilla-ts"`, `html-css-js` → `"vanilla"`.
- External resources: Tailwind CDN (`https://cdn.tailwindcss.com`) for the 8 react-family presets; jQuery 3.7.1 CDN for `html-css-js`; empty for `p5.js` and `typescript` (p5.js loads its own CDN scripts inside its `index.html` — see §2).

### Commented-out presets (verified)

| Key | `template` | `files` | Lines |
|---|---|---|---|
| `"next"` | `"nextjs"` | `null` (the `files: files['next']` line is commented out) | 28–34 |
| `"next-ts"` | `"nextjs"` | `files['next-ts']` | 35–40 |
| `"html-css"` | `"static"` | `files['html-css']` | 91–96 |

Note: `files['html-css']` is referenced in the commented block but **no `html-css` key exists** in the `presetFiles` export map (only `html-css-js`) — the commented entry would be broken if re-enabled. `next`/`next-ts` keys do exist in `presetFiles.ts` (see §2).

### Representative verbatim excerpt (the `react` entry, lines 16–21)

```ts
  "react": {
    template: "react",
    dependencies: {},
    externalResources: ["https://cdn.tailwindcss.com"],
    files: files['react'],
  },
```

---

## 2. `constants/presetFiles.ts` (1888 lines) — SKIMMED

> Explicitly: this file was **not** read in full. Head (lines 1–100), tail (lines 1838–1888), targeted middle reads (lines 1445–1529 `filesP5`, 1527–1591 `filesTypescript`, 1793–1847 `filesHtmlCssJs`), plus a grep of every top-level `const files*` declaration and every file key (`"/...`), which fully maps the structure. File *contents* are not reproduced here.

### Shape of a file bundle

Each preset is a plain object **keyed by virtual path**, each value an object with a `code` string — i.e. Sandpack's `SandpackFiles` record shape (`{ [path: string]: { code: string, ... } }`), **not** an array of `{name, content, type}`:

```ts
const filesReact = {
  "/App.js": {
    code:
      `export default function App() {
  return <h1>Hello React world</h1>
}
`
  },
  "/index.js": { code: `...` },
  "/package.json": { code: `{ "dependencies": { "react": "^18.0.0", ... } }`, /* visible/readonly commented out */ },
  "/public/index.html": { code: `<!DOCTYPE html>...` },
  "/styles.css": { code: `...` },
};
```

Optional per-file flags appear in commented form (`// visible: false`, `// readonly: true` at lines 35–36). One live usage of a flag: `filesP5`'s `/sketch.js` sets `active: true` (line 1480).

### Export map & keys (lines 1872–1888)

```ts
const presetFiles = {
  "react": filesReact,
  "react-ts": filesReactTs,
  "next": filesNext,
  "next-ts": filesNextTs,
  "styled-components": filesStyledComponents,
  "styled-components-ts": filesStyledComponentsTs,
  "framer-motion": filesFramerMotion,
  "framer-motion-ts": filesFramerMotionTs,
  "@react-three": filesReactThree,
  "@react-three-ts": filesReactThreeTs,
  "p5.js": filesP5,
  "typescript": filesTypescript,
  "html-css-js": filesHtmlCssJs,
}

export default presetFiles;
```

**13 keys in the export map** (11 active presets + `next` + `next-ts`). .plan/PLAN.md's "14 keys" is off by one: the 14th candidate is `filesHtmlCssJs00` (lines 1849–1869), a fully **commented-out** 3-file variant (`/index.html`, `/styles.css`, `/script.js`) that is not exported.

### Per-preset bundles (from the structural grep; line ranges of each `const` block)

| Key | const | Lines | File count | Files (virtual paths) |
|---|---|---|---|---|
| `react` | `filesReact` | 1–74 | 5 | `/App.js`, `/index.js`, `/package.json`, `/public/index.html`, `/styles.css` |
| `react-ts` | `filesReactTs` | 76–163 | 6 | `/App.tsx`, `/index.tsx`, `/package.json`, `/public/index.html`, `/styles.css`, `/tsconfig.json` |
| `next` | `filesNext` | 164–242 | 5 | `/next.config.js`, `/package.json`, `/pages/_app.js`, `/pages/index.js`, `/styles.css` |
| `next-ts` | `filesNextTs` | 243–947 | 9 | `/next.config.js`, `/package.json`, `/next-env.d.ts`, `/.eslintrc.json`, `/app/layout.tsx`, `/app/page.tsx`, `/app/globals.css`, `/app/page.module.css`, `/.codesandbox/tasks.json` |
| `styled-components` | `filesStyledComponents` | 948–1018 | 5 | same 5-file set as `react` |
| `styled-components-ts` | `filesStyledComponentsTs` | 1019–1109 | 6 | same 6-file set as `react-ts` |
| `framer-motion` | `filesFramerMotion` | 1110–1180 | 5 | same 5-file set as `react` |
| `framer-motion-ts` | `filesFramerMotionTs` | 1181–1274 | 6 | same 6-file set as `react-ts` |
| `@react-three` | `filesReactThree` | 1275–1349 | 5 | same 5-file set as `react` |
| `@react-three-ts` | `filesReactThreeTs` | 1350–1444 | 6 | same 6-file set as `react-ts` |
| `p5.js` | `filesP5` | 1445–1525 | 4 | `/index.html`, `/sketch.js` (with `active: true`), `/styles.css`, `/package.json` (one commented-out `/index.js`) |
| `typescript` | `filesTypescript` | 1527–1792 | 5 | `/index.html`, `/index.ts`, `/package.json`, `/styles.css`, `/tsconfig.json` (the tsconfig string alone spans ~211 lines, 1581–1792) |
| `html-css-js` | `filesHtmlCssJs` | 1793–1847 | 4 | `/index.html`, `/index.js`, `/package.json`, `/styles.css` |

### Languages / file types present

`.js`, `.ts`/`.tsx`, `.css`, `.html`, and JSON-family configs: `package.json`, `tsconfig.json`, `next.config.js`, `next-env.d.ts`, `.eslintrc.json`, `.codesandbox/tasks.json`. No `index.css` (the CSS file is `styles.css`); the HTML entry is `/public/index.html` for the react-family bundles and bare `/index.html` for `p5.js`, `typescript`, `html-css-js`.

### Bulk / generated nature

This is **bulk generated starter content** (1888 lines, the largest file in the repo): each preset is a self-contained Sandpack starter (Hello-world `App` components, boilerplate `index.js`/`index.tsx` entry points, a shared dark `styles.css` block, minimal `package.json` with `"main"` pointing at the entry). The `-ts` variants are the JS variants plus `tsconfig.json`. Notable content details:

- `filesReact`'s `/package.json` lists `react-scripts ^5.0.0` alongside `react`/`react-dom` (unusual for a Sandpack bundle; inert in practice).
- `filesP5`'s `/index.html` loads p5.js **1.9.4** + `p5.sound.min.js` from `cdnjs.cloudflare.com` via `<script>` tags (hence no `externalResources` in the preset).
- `filesHtmlCssJs`'s `/index.html` loads jQuery **3.7.1** from `code.jquery.com` — mirroring the preset's `externalResources` URL.
- `filesTypescript`'s `/index.html` has a **malformed script tag** `<script src="index.ts"></>` (line 1540 — truncated closing tag); its `/package.json` declares `typescript ^4.0.0` in devDependencies.
- `filesNextTs` is by far the largest bundle (704 lines), including a ~234-line `/app/page.module.css` and a ~151-line `/.codesandbox/tasks.json`.

---

## 3. Sandpack theming (`nightOwl`)

Per `00-inventory.md` §4 (not re-verified deeply in this sub-part): `nightOwl` from `@codesandbox/sandpack-themes` is imported at **`components/SandEditor.tsx:4`** and **`components/SandEditorLoaded.tsx:4`**, alongside the `@codesandbox/sandpack-react` component imports. (Full theming/consumption details belong to sub-part 6b.)

Contrast: **`SandPreview.tsx` does NOT use `nightOwl`** — it passes the string `theme="dark"` to its `SandpackProvider` (line 23).

---

## 4. `components/SandPreview.tsx` (49 lines, read fully)

### Full verbatim excerpt

```tsx
"use client"
import { SandpackFiles, SandpackLayout, SandpackPreview, SandpackProvider } from '@codesandbox/sandpack-react';
import React from 'react';
import { CobbleServer } from './SandEditorLoaded';
import presets from '@constants/presets';


type SandPreviewProps = {
  cobble: CobbleServer;
  disabled: boolean;
}

export default function SandPreview({ cobble, disabled }: SandPreviewProps) {


  return (
    <>
      <SandpackProvider
        customSetup={{
          dependencies: presets[cobble.preset].dependencies,
        }}
        files={cobble.files as SandpackFiles}
        theme="dark"
        template={presets[cobble.preset].template}
        options={{
          externalResources: presets[cobble.preset].externalResources,
          // visibleFiles: ["/App.js", "/Button.js"],
          // activeFile: cobble.activeFile,

        }}
      >
        <SandpackLayout
          style={{
            // flex: '1 1 0'
            // paddingBottom: '20px',
            border: 'none',
          }}
        >
          <SandpackPreview
            showRefreshButton={false}
            showOpenInCodeSandbox={false}
          />
        </SandpackLayout>
        {/* <div className="absolute w-full h-full top-0 rounded-2xl border-3 border-white z-1" >
        </div> */}
      </SandpackProvider>
    </>
  )
}
```

### What it renders / props

- Client component (`"use client"`). Props: **`cobble: CobbleServer`** and **`disabled: boolean`**.
  - `CobbleServer` = `Cobble & { _id: string }` (defined at `components/SandEditorLoaded.tsx:26-35`): `{ title: string; preset: Preset; files: {}; activeFile?: string; resizeValue: number; _id: string }`.
  - ⚠️ **`disabled` is destructured but never used** in the component body (no read-only wiring; the preview is read-only simply because it renders no editor/file-explorer components).
- Render tree: `SandpackProvider` → `SandpackLayout` (inline `style={{ border: 'none' }}`) → `SandpackPreview` with `showRefreshButton={false}` and `showOpenInCodeSandbox={false}`.
- **`SandpackFiles` is imported but only used as a type cast** (`cobble.files as SandpackFiles`) — no `<SandpackFiles/>` component is rendered, so this is a **preview-only, read-only** Sandpack surface.
- Provider config:
  - `files={cobble.files}` — the **saved bundle from the cobble document**, NOT `presets[...].files`. Presets contribute only `template`, `dependencies`, `externalResources`.
  - `customSetup={{ dependencies: presets[cobble.preset].dependencies }}` (always `{}` per §1).
  - `theme="dark"` (string; not `nightOwl`).
  - `template={presets[cobble.preset].template}`.
  - `options.externalResources = presets[cobble.preset].externalResources`; `visibleFiles` and `activeFile` options exist only as comments (so `cobble.activeFile` is ignored here).
- Preset lookup is **unguarded**: `presets[cobble.preset]` would throw at runtime for a cobble whose stored `preset` key is not one of the 11 active keys (e.g. a cobble saved with `next`/`next-ts`/`html-css` before they were commented out, or a typo).

### Usage

- **`components/CobbleList.tsx:147-150`** — one `<SandPreview cobble={cobble} disabled={true} />` per cobble card (inside NextUI `Card`, with title/preset `Chip`, delete + open buttons):

```tsx
<SandPreview
  cobble={cobble}
  disabled={true}
/>
```

- **`app/cairn/page.tsx`** (`/cairn`, 27 lines) is the only route rendering `CobbleList` (line 22: `<CobbleList cobbles={cobbles} />`), fed by `getCobbles()` from `lib/getCobbles.ts` (RSC data fetch, line 9). So `/cairn` shows a live, read-only preview of every stored cobble in a responsive grid (`grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4`, `CobbleList.tsx:59`).
- No other component imports `SandPreview` (verified by import scan in this sub-part; `SandEditor.tsx`/`SandEditorLoaded.tsx` build their own providers).

---

## 5. Preset → files flow (data side)

```
preset key (string, e.g. "react-ts")
   │
   ▼
presets[key]  →  { template: SandpackPredefinedTemplate,
                   dependencies: {},
                   externalResources: string[],
                   files: SandpackFiles }
   │
   ├─ .files  → SandpackProvider files  (for NEW cobbles: the starter bundle)
   ├─ .template / .dependencies / .externalResources
   │        → SandpackProvider template / customSetup.dependencies / options.externalResources
   └─ for EXISTING cobbles (SandPreview): files come from cobble.files (the saved
        MongoDB document), while template/dependencies/externalResources are
        still resolved from presets[cobble.preset].
```

- The consumer side (which component builds the provider for the editor, how a new cobble is initialized from `presets[key].files`, save flow, preset switching) is covered by **sub-part 6b** (`SandEditor.tsx` / `SandEditorLoaded.tsx`).
- Data contract established here: a preset key yields exactly `{ template, dependencies, externalResources, files }`; `files` is a `SandpackFiles` record (path → `{ code }`) of 4–9 starter files; `dependencies` is always empty; `externalResources` is 0–1 CDN URL(s).
- The cobble document shape that carries the bundle forward: `{ title, preset, files, activeFile?, resizeValue, _id }` (`Cobble`/`CobbleServer` in `SandEditorLoaded.tsx:26-35`).
# 6b. Editor architecture — SandEditor & SandEditorLoaded

Scope: `components/SandEditor.tsx` (356 lines, read in full) and `components/SandEditorLoaded.tsx` (367 lines, read in full), plus skims of their small dependencies: `hooks/useWindowSize.ts` (37), `hooks/useDocumentClientSize.ts` (38), `components/ResizablePanel.tsx` (84), `components/PresetDropdown.tsx` (61), `components/Loader.tsx` (55), `components/AlertMessage.tsx` (30), `app/editor/page.tsx` (9), `app/editor/[id]/page.tsx` (25), `lib/getCobble.ts` (19). Presets, `presetFiles`, and `SandPreview` are documented in **6a** and are referenced here, not repeated.

The two files are ~90% line-for-line duplicates. The only structural difference: `SandEditorLoaded` additionally receives a saved `cobble: CobbleServer` prop, seeds state from it, and POSTs to `/api/editCobble?id=`. A unified walkthrough follows; per-file line numbers are given as `SE:line` / `SEL:line`.

---

## 1. Shared architecture

### 1.1 Component shape & Sandpack nesting

Both files have the same two-component split:

- **Outer default export** (`SandEditor` SE:320–355 / `SandEditorLoaded` SEL:329–366): owns the `preset` state, defines `onChangePreset`, and renders `SandpackProvider` (all provider props derive from `preset` + the preset table from 6a).
- **Inner `SandLayout`** (SE:46–316 / SEL:60–326): consumes `useSandpack()`, renders the UI chrome (title input, file controls, preset dropdown) plus the `SandpackLayout` tree, and owns the save flow.

Sandpack nesting (identical in both):

```
SandpackProvider            (SE:329 / SEL:338)
└── SandLayout              (SE:350 / SEL:359)
    ├── <div ref={lazyAnchorRef}>       (SE:143 / SEL:159) — chrome wrapper
    │   ├── AnimatePresence → AlertMessage (error / success)   (SE:144–147 / SEL:160–163)
    │   ├── title Input + save Button (endContent)             (SE:150–168 / SEL:166–183)
    │   ├── new-file Input + "delete active file" Button       (SE:172–206 / SEL:187–221)
    │   ├── "add new file" / "save new file" Button            (SE:208–215 / SEL:223–230)
    │   └── PresetDropdown  (SE:216–220 only — absent in SEL)
    └── <div grow pt-3 flex flex-col relative>  (SE:224 / SEL:234, SEL adds overflow-hidden)
        ├── SandpackLayout  (SE:225–229 / SEL:235–241)
        │   ├── SandpackFileExplorer   (SE:233–239 / SEL:244–249) — only when width > 768
        │   ├── ResizablePanel > SandpackCodeEditor  (SE:243–260 / SEL:254–271) — width > 768
        │   │   └── (mobile fallback: bare SandpackCodeEditor)  (SE:262–277 / SEL:273–288)
        │   ├── {/* <SandpackConsole /> */}  (SE:279 / SEL:290) — commented out
        │   └── SandpackPreview         (SE:280–287 / SEL:291–298)
        └── AnimatePresence → black loading veil while status is 'initial'  (SE:289–308 / SEL:300–319)
```

`SandpackConsole` is imported in both but only appears in a comment; there is no live console pane. The loading veil is an absolute `bg-black rounded-2xl` div rendered while `(!status || status === 'initial')` (SE:290 / SEL:301), covering only the editor/preview area (it sits inside the second wrapper div, not the chrome).

### 1.2 `SandpackProvider` props

| Prop | SandEditor | SandEditorLoaded |
|---|---|---|
| `style` | `{ display:'flex', flexDirection:'column', flexGrow:1, padding:16 }` (SE:330–335) | identical (SEL:339–344) |
| `files` | `presets[preset].files as SandpackFiles` (SE:339) | `cobble.files` (SEL:348, no cast) |
| `theme` | `nightOwl` (SE:340) | `nightOwl` (SEL:349) |
| `template` | `presets[preset].template` (SE:341) | `presets[cobble.preset].template` (SEL:350) |
| `options.externalResources` | `presets[preset].externalResources` (SE:343) | `presets[cobble.preset].externalResources` (SEL:352) |
| `customSetup` | commented out (SE:336–338) | commented out (SEL:345–347) |
| `autoSave` | commented out (SE:348) | commented out (SEL:357) |

Key point: in both, **`files` is the source of the sandbox contents** — the preset starter bundle for new cobbles, the saved MongoDB bundle for loaded ones — while `template` / `externalResources` always come from `presets[...]` (6a §1). `options.visibleFiles` / `options.activeFile` exist only as comments in both (SE:344–345 / SEL:353–354), so `cobble.activeFile` is **not** restored on load; `activeFile` is whatever Sandpack activates from the files.

### 1.3 Hooks & shared state

| Hook / state | Source | Usage (SE / SEL) |
|---|---|---|
| `useSandpack()` | `@codesandbox/sandpack-react` | SE:54 / SEL:69, inside `SandLayout` |
| `sandpack.{files, addFile, activeFile, deleteFile, lazyAnchorRef, openFile, status}` | — | destructured SE:55 / SEL:70; all used (files→save body, addFile/openFile→new-file flow, deleteFile→delete button, lazyAnchorRef→chrome wrapper, status→loading veil) |
| `sandpack.{runSandpack, updateFile, updateCurrentFile}` | — | destructured **SE:55 only**; all three unused in either file |
| `sandpack.visibleFiles` | — | destructured SE:55 / SEL:70; unused in both |
| `useDocumentClientSize()` | `hooks/useDocumentClientSize.ts` | `{ width }` SE:57 / SEL:72 — initial `document.documentElement.clientWidth` (0 in SSR), then `window.innerWidth` on resize |
| `useWindowSize()` | `hooks/useWindowSize.ts` | `{ height }` SE:58 / SEL:73 — initial `undefined` (SSR/hydration match), then `window.innerHeight` |
| `useUser()` | `@clerk/nextjs` | `{ user, isLoaded }` SE:69 / SEL:84 — save guard only |
| `useState` ×6 (SE:47–52 / SEL:61–66) | — | `title`, `newFileName`, `showNewFileInput`, `error`, `message`, `saved` |
| `useState` ×2 (SE:61,63 / SEL:76,67) | — | `initWidth`, `resizeValue` (see table below) |
| `useEffect` (SE:65–67 / SEL:78–80) | — | syncs `initWidth` to `resizeValue` on `[resizeValue, width]` changes |
| `useCallback` | — | `saveCobble` (SE:72 / SEL:88), `deleteActiveFile` (SE:110 / SEL:126); `saveNewFile`/`addNewFile` are plain functions in both (SE:114,132 / SEL:130,148) |

State seeding & flow (initial values differ — see §2):

| State | SE initial | SEL initial | Where it flows |
|---|---|---|---|
| `title` | `''` (SE:47) | `cobble.title` (SEL:61) | Input value → save body |
| `resizeValue` | `initWidth` (SE:63) | `cobble.resizeValue` (SEL:67) | `ResizablePanel` `setResizeValue` → save body |
| `initWidth` | `(width - 200 - 32) / 2` (SE:61) | `cobble.resizeValue` (SEL:76) | `ResizablePanel` `initWidth` |
| `preset` (outer) | `'react'` (SE:321) | `cobble.preset` (SEL:330) | provider `files`/`template`/`externalResources` + save body |
| `files`, `activeFile` | from live `sandpack` (SE:55) | from live `sandpack` (SEL:70) | save body |
| `saved`, `error`, `message` | `false` / `''` / `''` | same | save button disabled state, `AlertMessage` rendering |

Derived layout values (both): `minWidth = 200` (SE:59 / SEL:74), `maxWidth = width - 32 - (minWidth*2)` (SE:60 / SEL:75), and

```ts
// SE:138 (SEL:154 — breakpoint 420 instead of 540)
const sandpackComponentHeight = !!height ? width <= 540 ? (height - 238) / 2 : width <= 768 ? (height - 194) / 2 : (height - 148) : 0;
```

i.e. full height (`height - 148`) on desktop, halved on tablet/mobile.

### 1.4 UI chrome (NextUI + framer-motion)

| Element | SE | SEL | Notes |
|---|---|---|---|
| Title `Input` | 150–168 | 166–183 | `color="primary" radius="full" size="md" placeholder="new cobble"` |
| Save `Button` (Input `endContent`) | 158–166 | 174–181 | `variant="flat" size="sm" disabled={saved}`; label `<Loader/>` while saving else `'save cobble'`. SE has `className="px-4"`, SEL does not |
| New-file `Input` (in `motion.div`) | 179–189 | 194–204 | `placeholder="newFileName.txt"`, `disabled={!showNewFileInput}`; cross-fades with delete button via `AnimatePresence` + `toolVariants` (module-level, SE:22–44 / SEL:36–58) |
| "delete active file" `Button` | 197–205 | 212–219 | `color="danger" variant="ghost"`, calls `deleteActiveFile()` → `deleteFile(activeFile)` |
| "add new file" / "save new file" `Button` | 208–215 | 223–230 | toggles `showNewFileInput`; on save: `addFile({ ["/"+name]: { code: '' } }, undefined, true)` + `openFile` (SE:114–130 / SEL:130–146) |
| `PresetDropdown` | 216–220 | **absent** | `onSelect={onChangePreset} selected={preset}` |
| `SandpackLayout` | 225–229 | 235–241 | `style={{ borderRadius:'14px', borderWidth:0 }}`; SEL adds `width:'100%'` |
| `SandpackFileExplorer` | 233–239 | 244–249 | only `!!height && width > 768`; `style={{ height: sandpackComponentHeight, flexGrow: 0, width: minWidth }}` |
| `ResizablePanel` | 243–248 | 254–259 | `initWidth / minWidth / maxWidth / setResizeValue` |
| `SandpackCodeEditor` | 249–260 (desktop), 262–277 (mobile) | 260–271 / 273–288 | `showTabs, showInlineErrors, showLineNumbers, wrapContent` all `true`; `closableTabs` commented out; height = `sandpackComponentHeight` |
| `SandpackPreview` | 280–287 | 291–298 | `style={{ height: sandpackComponentHeight }}`, `showOpenInCodeSandbox={false}`; `showRefreshButton`/`showRestartButton` commented out |
| Loading veil | 289–308 | 300–319 | see 1.1 |
| `AlertMessage` | 145–146 | 161–162 | `<AlertMessage type="error" message={error}/>` and `<AlertMessage message={message}/>` in an `AnimatePresence` |
| `Loader` | 166 | 181 | 10px CSS-animated dot (`components/Loader.tsx`, styled-jsx) inside the save button |

`ResizablePanel` (`components/ResizablePanel.tsx`, 84 lines): framer-motion `useMotionValue` initialized to `initWidth` clamped into `[minWidth, maxWidth]` (line 25–27); a right-edge drag handle (`drag="x"`, `dragMomentum={false}`, lines 63–81) updates the motion value **and** calls `setResizeValue(newWidth)` on every drag step (lines 28–40), which is what persists the width into the cobble doc; double-click on the panel resets to `initWidth` (lines 59–61).

### 1.5 Save flow (client-side, end-to-end)

Identical in both except the endpoint and response handling:

1. Click "save cobble" → `saveCobble` (SE:72 / SEL:88).
2. **Guard** (SE:73 / SEL:89): `if (!!title && (!!isLoaded && !!user))` — else if `!title` → error `"A title is required"` (4 s, SE:99–102 / SEL:115–118); else → error `'Sorry, guests cannot save projects'` (4 s, SE:103–106 / SEL:119–122).
3. `setSaved(true)` → save button disables and shows `<Loader/>`.
4. `fetch` POST with `JSON.stringify({ title, preset, files, activeFile, resizeValue })`; headers `Accept: "application/json, text/plain, */*"` and nonstandard `"Description-Type": "application/json"` (server never reads it — see 05-api-routes.md):
   - SE: `"/api/addCobble"` (SE:76)
   - SEL: `"/api/editCobble?id=" + cobble._id` (SEL:92)
5. Response JSON is fetched then **discarded**: SE:90 `let savedCobble = await response.json();` (variable unused); SEL:106 `response = await response.json();` (reassigns the fetch `response` variable, also unused). **No `response.ok` check** — an HTTP 500 with a parseable JSON body is treated as success.
6. On success: `setError('')`, `setSaved(false)`, `setMessage('saved! :)')`, cleared after 3 s (SE:91–94 / SEL:107–110). **No navigation, no state update** — the user stays in the editor; the cobble only appears in `/cairn`'s `CobbleList` after visiting that page.
7. `catch (errorMessage: unknown)` → `setError(errorMessage as string)`, `setSaved(false)` (SE:95–98 / SEL:111–114). Catches fetch/JSON-parse failures; the API routes' `throw new Error(e).message` produces a 500 response, not a rejected promise (server behavior in 05-api-routes.md).

Dependency arrays: SE:108 `[activeFile, files, preset, title, isLoaded, resizeValue, user]`; SEL:124 adds `cobble._id`.

### 1.6 Theme

`nightOwl` from `@codesandbox/sandpack-themes` is imported at SE:4 / SEL:4 and passed **only** to `SandpackProvider theme={nightOwl}` (SE:340 / SEL:349). No theme prop is passed to `SandpackCodeEditor`/`SandpackPreview` (they inherit from the provider context). This contrasts with `SandPreview.tsx`, which uses `theme="dark"` (6a §3).

### 1.7 Shared verbatim excerpts

**Provider block** — `SandEditor.tsx:329–349` (SEL:338–357 differs only in the `files`/`template`/`options` sources, §2):

```tsx
<SandpackProvider
  style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, padding: 16 }}
  files={presets[preset].files as SandpackFiles}
  theme={nightOwl}
  template={presets[preset].template}
  options={{
    externalResources: presets[preset].externalResources,
  }}
>
  <SandLayout onChangePreset={onChangePreset} preset={preset} />
</SandpackProvider>
```

**Save fetch block** — `SandEditor.tsx:74–94` (SEL:89–110: endpoint `"/api/editCobble?id=" + cobble._id`, response line is `response = await response.json();`):

```tsx
        setSaved(true);
        let response = await fetch("/api/addCobble", {
          method: "POST",
          body: JSON.stringify({
            title,
            preset,
            files,
            activeFile,
            resizeValue,
          }),
          headers: {
            Accept: "application/json, text/plain, */*",
            "Description-Type": "application/json",
          },
        });
        let savedCobble = await response.json();
        setError('');
        setSaved(false);
        setMessage('saved! :)')
        setTimeout(() => setMessage(''), 3000);
```

**Editor pane props** — `SandEditor.tsx:249–260` (SEL:260–271 identical):

```tsx
<SandpackCodeEditor
  style={{ height: !!height ? sandpackComponentHeight : '10px', minHeight: 0 }}
  showTabs={true}
  showInlineErrors={true}
  showLineNumbers={true}
  wrapContent={true}
/>
```

**Loading veil** — `SandEditor.tsx:289–308` (SEL:300–319 identical):

```tsx
<AnimatePresence initial={false}>
  {(!status || status === 'initial') &&
    <motion.div
      className="h-full w-full absolute top-0 left-0 bg-black rounded-2xl"
      initial="init" animate="anim" exit="init"
      variants={{ init: { opacity: 0 }, anim: { opacity: 1 } }}
    />
  }
</AnimatePresence>
```

---

## 2. Differences: SandEditor (new cobble) vs SandEditorLoaded (saved cobble)

| Aspect | SandEditor | SandEditorLoaded |
|---|---|---|
| Props | none | `{ cobble: CobbleServer }` (SEL:16–18) |
| `preset` state init | `'react'` (SE:321) | `cobble.preset` (SEL:330) |
| `title` state init | `''` (SE:47) | `cobble.title` (SEL:61) |
| `resizeValue` / `initWidth` init | `(width - 200 - 32) / 2` (SE:61,63) | `cobble.resizeValue` (SEL:67,76) |
| Provider `files` | `presets[preset].files as SandpackFiles` (SE:339) | `cobble.files` (SEL:348) |
| Provider `template` / `externalResources` | from `presets[preset]` (SE:341,343) | from `presets[cobble.preset]` (SEL:350,352) — pinned to the stored preset, not the `preset` state |
| Save endpoint | `/api/addCobble` (SE:76) | `/api/editCobble?id=` + `cobble._id` (SEL:92) |
| Save response line | `let savedCobble = await response.json();` unused (SE:90) | `response = await response.json();` reassignment, unused (SEL:106) |
| `saveCobble` deps | SE:108 | SEL:124 — adds `cobble._id` |
| `PresetDropdown` in chrome | yes (SE:216–220) | **no** — preset UI is absent; preset locked to `cobble.preset` |
| Mobile height breakpoint | `width <= 540` (SE:138) | `width <= 420` (SEL:154) |
| Save button className | `px-4` (SE:159) | none (SEL:174) |
| Editor wrapper div | `grow pt-3 flex flex-col relative` (SE:224) | adds `overflow-hidden` (SEL:234) |
| `SandpackLayout` style | radius/border only (SE:225–229) | adds `width: '100%'` (SEL:239) |
| `sandpack` destructure | adds `runSandpack, updateFile, updateCurrentFile` (SE:55, all unused) | no (SEL:70) |
| Unused imports | `Suspense` (SE:2), `SandpackFile` (SE:3), `SandpackConsole` (SE:3, comment-only), `SandpackFiles` (SE:3, type-cast-only) | `Sandpack` (SEL:3), `SandpackConsole` (SEL:3, comment-only), `SandpackFiles` (SEL:3, no cast used) |

### `Cobble` / `CobbleServer` type exports — `SandEditorLoaded.tsx:26–35` (verbatim)

These are the app-wide data types, imported by `SandPreview`, `CobbleList`, `app/cairn/page.tsx`, and `app/editor/[id]/page.tsx`:

```ts
26  export type Cobble = {
27    title: string;
28    preset: Preset;
29    files: {};
30    activeFile?: string;
31    resizeValue: number;
32  }
33  export type CobbleServer = Cobble & {
34    _id: string;
35  }
```

Notes: `files` is typed as bare `{}` (not `SandpackFiles`); `preset` is `Preset` (`keyof typeof presets`, from `PresetDropdown.tsx:8`). The save body in both editors serializes exactly `{ title, preset, files, activeFile, resizeValue }`, matching `Cobble` minus `_id`.

Render-tree differences are limited to the table above — the SandpackLayout tree (file explorer / resizable editor / preview / veil) is structurally identical.

---

## 3. Where each is used

| Route | Page | Component |
|---|---|---|
| `/editor` | `app/editor/page.tsx` (9 lines) | `<SandEditor />` (line 6) — no props, no `Suspense` wrapper |
| `/editor/[id]` | `app/editor/[id]/page.tsx` (25 lines) | `<SandEditorLoaded cobble={cobble} />` (lines 20–22) |

The `[id]` page is an **async RSC** page: line 12 `const cobbleRaw: unknown = await getCobble(params.id)` (via `lib/getCobble.ts:8–14` — `db("cobble").collection("cobbles").findOne({ _id: new ObjectId(id) })`), line 14 `const cobble: CobbleServer = JSON.parse(JSON.stringify(cobbleRaw))` — a deep copy that strips `ObjectId`/MongoDB-specific values into a plain JSON-serializable object before passing to the client component. No error/empty handling for a missing `id` (a `null` doc would flow into `SandEditorLoaded` and throw at `cobble.title`).

---

## 4. Preset switching behavior

**SandEditor (new cobble):** `PresetDropdown` (SE:216–220) calls `onSelect` → `onChangePreset` (SE:323–325) → `setPreset` in the outer component. Because the provider reads `files={presets[preset].files}`, `template={presets[preset].template}`, and `externalResources` from the **current** `preset` state (SE:339, 341, 343), a preset change re-renders `SandpackProvider` with the new preset's starter bundle. `SandpackProvider` syncs a changed `files` prop into the sandbox store, so **the entire file tree is replaced by the new preset's starter files and all unsaved edits are lost — with no confirmation dialog.** `SandLayout` is not remounted (its `title`/`newFileName`/`showNewFileInput` state persists across the switch). The save body then sends the live `sandpack.files` (now the new preset bundle) together with the new `preset` — so saving after a switch persists the starter bundle (plus any post-switch edits) under the current title.

**SandEditorLoaded (saved cobble):** there is **no** `PresetDropdown` in the chrome (the SEL:223–230 button is the last control), so the user cannot switch presets at all. The `preset` state is seeded from `cobble.preset` (SEL:330) and the provider is pinned to `presets[cobble.preset].template` / `.externalResources` with `files={cobble.files}` (SEL:348–352) — even the (unused-in-UI) `preset` state would not affect the provider. The `onChangePreset`/`preset` props are still threaded into `SandLayout` (SEL:359–363), so the save body's `preset` field would reflect a change if one ever occurred, but no UI path exists to trigger it.

---

## Uncertainties / notes for later steps

- The claim that `SandpackProvider` replaces sandbox contents when its `files` prop changes is **library behavior** (`@codesandbox/sandpack-react` watches the `files` prop and syncs it into the store), not code visible in this repo — no repo-side `key`/remount trick is used; if 6b's preset-switch description needs a citation, it would be the sandpack-react package, not the app source.
- `lib/getCobble.ts:17` does `throw new Error(e as string)` where `e` is `unknown` (same `new Error(e).message`-family quirk as the API routes, 05-api-routes.md).
- `SandPreview.tsx`'s unguarded `presets[cobble.preset]` lookup (6a §4) is the same unguarded pattern as the provider lookups here; a cobble stored with a commented-out preset key (`next`, `next-ts`, `html-css`) would throw in all of these.
- `app/editor/[id]/page.tsx` has no not-found handling for a missing cobble (relevant to §18 gotchas).
- `useDocumentClientSize` initializes from `document.documentElement.clientWidth/clientHeight` but its resize handler sets `window.innerWidth/innerHeight` (hooks/useDocumentClientSize.ts:13–14 vs 22–25) — a minor source-of-truth inconsistency; both hooks are only ever used for one dimension each in these files (`width` from the former, `height` from the latter).
# 7. Data & persistence

## 7.1 Storage

MongoDB via the official `mongodb` driver (`^6.1.0`, `package.json`). **No ORM, no query builder** — every access is a raw driver call. There is exactly **one database (`"cobble"`) and one collection (`"cobbles"`)** across all live code paths, and **no indexes are created anywhere** (no `createIndex` in the repo; the implicit `_id` index is the only one).

**Connection singleton — `lib/mongodb.ts` (33 lines, the standard Next.js/MongoDB pattern):**

- Line 1: `import { MongoClient } from 'mongodb'`.
- Lines 3–5: **throws at module load** if `process.env.MONGODB_URI` is missing (`throw new Error('Invalid/Missing environment variable: "MONGODB_URI"')`) — so the app crashes on first import of any module that (transitively) imports this file, not at query time.
- Line 7: `const uri = process.env.MONGODB_URI`; line 8: `const options = {}`.
- Lines 10–11: module-scoped `let client` / `let clientPromise: Promise<MongoClient>`.
- Lines 13–24 (dev): caches the `client.connect()` promise on `globalThis._mongoClientPromise`, so HMR module reloads in `next dev` reuse the one connection instead of leaking clients:
  ```ts
  let globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>
  }
  if (!globalWithMongo._mongoClientPromise) {
    client = new MongoClient(uri, options)
    globalWithMongo._mongoClientPromise = client.connect()
  }
  clientPromise = globalWithMongo._mongoClientPromise
  ```
- Lines 25–29 (production): fresh `new MongoClient(uri, options)` + `client.connect()` per module load.
- Line 33: `export default clientPromise` — every consumer `await clientPromise` (no per-call connect/disconnect; the client is never closed in app code).

**Data-integrity landmine:** `pages/api/getCobble.js:7` reads `client.db("sondages")` — a **different database name** than every other file (all use `"cobble"`). The route is dead (no client references it; see 05-api-routes.md), so it has never served data, but if it were revived it would query a non-existent/empty DB and always return `null`.

## 7.2 The "cobble" document — schema

**Types** — `components/SandEditorLoaded.tsx:26–35` (exported app-wide; imported by `SandPreview`, `CobbleList`, `app/cairn/page.tsx:2`, `app/editor/[id]/page.tsx:1`):

```ts
export type Cobble = {
  title: string;
  preset: Preset;
  files: {};
  activeFile?: string;
  resizeValue: number;
}
export type CobbleServer = Cobble & {
  _id: string;
}
```

**What is actually written** (verified against both write sites — identical 5-field set):

| Field | Type | Written by | Notes |
|---|---|---|---|
| `title` | string | `pages/api/addCobble.js:10` (insertOne), `pages/api/editCobble.js:18` ($set) | free text from the title Input |
| `preset` | `Preset` = `keyof typeof presets` (`components/PresetDropdown.tsx:8`) | same two sites | one of the 11 active preset keys (06a); a doc stored with a commented-out key (`next`, `next-ts`, `html-css`) would throw in the unguarded `presets[cobble.preset]` lookups |
| `files` | typed as bare `{}` in `Cobble`; at runtime a Sandpack `SandpackFiles` record — `path → { code: string, ... }` | same two sites (from live `sandpack.files`) | **can be large**: a first save stores the entire preset starter bundle plus user edits (the 13 bundles in `constants/presetFiles.ts` total 1888 lines), so docs are tens of KB at minimum |
| `activeFile` | `string \| undefined` | same two sites (from live `sandpack.activeFile`) | **stored but never restored** — the provider's `options.activeFile` is commented out in both editors (06b §1.2) |
| `resizeValue` | number | same two sites (from `ResizablePanel` drag, 06b §1.4) | editor pane width in px |
| `_id` | MongoDB `ObjectId` | auto-generated by `insertOne` | stringified on read by the JSON deep-copy (`JSON.parse(JSON.stringify(...))`) in `app/editor/[id]/page.tsx:14` and `app/cairn/page.tsx:11`, which is what makes `CobbleServer._id: string` true |

**What is NOT stored:** no user/owner id, no `createdAt`/`updatedAt` timestamps, no versioning or revision history, no visibility flag. A cobble is identified only by its `_id`.

## 7.3 CRUD flow, end to end

| Op | UI trigger | Transport | Storage |
|---|---|---|---|
| CREATE | `/editor` save button (`SandEditor.tsx:158–166`) | client `fetch` POST `/api/addCobble` (`SandEditor.tsx:76`) | `pages/api/addCobble.js:9–15` `insertOne` (legacy API route) |
| READ ONE | navigating to `/editor/[id]` | async RSC page, no HTTP hop | `lib/getCobble.ts` `findOne` |
| READ LIST | navigating to `/cairn` | async RSC page, no HTTP hop | `lib/getCobbles.ts` `find({}).limit(20).toArray()` |
| UPDATE | `/editor/[id]` save button (`SandEditorLoaded.tsx:174–181`) | client `fetch` POST `/api/editCobble?id=` (`SandEditorLoaded.tsx:92`) | `pages/api/editCobble.js:12–25` `updateOne` `$set` |
| DELETE | `/cairn` card "delete" button (`CobbleList.tsx:108–115`) | `"use server"` action call | `lib/deleteCobble.ts` `deleteOne` + `revalidatePath('/cairn')` |

Client-side save guards are in the editor components (06b §1.5): non-empty title + loaded Clerk `user`, response discarded with **no `response.ok` check**. The server validates nothing.

**`lib/getCobble.ts` (19 lines)** — `findOne` by ObjectId; returns `null` for a missing id (the caller does not handle that, see below):

```ts
export default async function getCobble(id: string) {
  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    const cobble = await db.collection("cobbles").findOne({
      _id: new ObjectId(id),
    });
    
    return (cobble)
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }
}
```
(Catch quirk: `throw new Error(e as string)` where `e` is `unknown` — same family as the API routes' `throw new Error(e).message`, 05-api-routes.md.)

**`lib/getCobbles.ts` (17 lines)** — note the inert `"use sever"` directive typo on line 1 (should be `"use server"`; harmless since this module is imported from an RSC, not called as an action):

```ts
export default async function getCobbles() {
  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    const cobbles = await db.collection("cobbles").find({}).limit(20).toArray();

    return (cobbles);
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }
}
```
No sort order — the 20 docs come back in natural (insertion) order, so the cairn wall shows the **oldest** 20 cobbles; anything beyond 20 is silently unreachable from the list.

**`lib/deleteCobble.ts` (23 lines)** — the only `"use server"` action in the app:

```ts
"use server"
import clientPromise from "./mongodb";
import { ObjectId } from "mongodb";
import { revalidatePath } from 'next/cache'

export default async function deleteCobble(id: string) {

  try {
    const client = await clientPromise;
    const db = client.db("cobble");

    const cobble = await db.collection("cobbles").deleteOne({
      _id: new ObjectId(id),
    });

    revalidatePath('/cairn')

    return cobble;
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }
};
```
`revalidatePath('/cairn')` (line 16) drops the cairn page cache so the deleted card disappears on re-render; the `deleteOne` result (`{acknowledged, deletedCount}`) is returned to the client and ignored.

**Read call sites (RSC pages):**

```tsx
// app/editor/[id]/page.tsx:11–14
export default async function Page({ params }: PageProps) {
  const cobbleRaw: unknown = await getCobble(params.id);
  const cobble: CobbleServer = JSON.parse(JSON.stringify(cobbleRaw));
  // → <SandEditorLoaded cobble={cobble} /> (lines 20–22)
```
No not-found handling: a missing id makes `getCobble` return `null`, the deep-copy yields `null`, and `SandEditorLoaded` throws on `cobble.title` (06b, uncertainties).

```tsx
// app/cairn/page.tsx:8–11
export default async function Cairn() {
  const cobblesRaw: unknown[] = await getCobbles();
  const cobbles: CobbleServer[] = JSON.parse(JSON.stringify(cobblesRaw));
```
Empty state at lines 13–16: `<p>no cobble thrown yet...</p>`.

**DELETE call site — `components/CobbleList.tsx`** (`"use client"`, line 1; action imported at line 9). The delete button is **client-side Clerk-gated** — rendered only when `isLoaded && user` (line 92); guests see title + preset chip + "open" link with no delete control (lines 130–142):

```tsx
const { user, isLoaded } = useUser();            // :31

const onClickDeleteCobble = async (id: string) => {
  await deleteCobble(id)                          // :33–35
}
...
<Button
  className="px-4 w-full mt-auto"
  color="danger"
  onClick={() => onClickDeleteCobble(cobble._id)} // :111
  radius="full"
  variant="ghost"
  size="sm"
>delete</Button>                                  // :108–115
```
No confirmation dialog, no loading state on the button, and no `try/catch` around the action call — a failed delete surfaces as an unhandled promise rejection in the client console; the card only disappears if the revalidation re-renders.

## 7.4 Ownership

**Ownership is not implemented.** Documents carry no user id, so:

- Any signed-in user can **edit** any cobble — `editCobble.js` matches on `_id` only, with the id taken from the URL, and the handler performs no auth/ownership check (05-api-routes.md).
- Any signed-in user can **delete** any cobble — `lib/deleteCobble.ts` does no `auth()`; only the client hides the button from guests (`CobbleList.tsx:92`).
- Every user **sees every cobble** — `getCobbles.ts` queries `find({})` with no user filter (the cairn wall is effectively a global gallery).

The one layer of protection is the Clerk `authMiddleware` (`middleware.ts:6–13`, `publicRoutes: ['/', '/cairn', '/editor', '/editor/:id']`; matcher line 16 `["/((?!.+\\.[\\w]+$|_next).*)", "/", "/(api|trpc)(.*)"]`), which rejects **anonymous** requests to `/api/*` and to server-action invocations. The gap is per-user authorization, not authentication.

**What adding ownership would involve:**

1. **Storage** — add a `userId` field (the Clerk `user.id` string) to the cobble doc, set at insert in `pages/api/addCobble.js:9–15`.
2. **Types** — add `userId: string` to `Cobble`/`CobbleServer` (`SandEditorLoaded.tsx:26–35`).
3. **Writes** — resolve the session **server-side** with `auth()` from `@clerk/nextjs` inside `addCobble.js` and `editCobble.js` (neither does any auth today; the client's `useUser` is not a trustworthy source — a client-sent `user.id` in the body would be spoofable). In `editCobble.js`, match `updateOne` on `{ _id: new ObjectId(id), userId }` (currently `_id` only, lines 12–25).
4. **Delete** — `auth()` inside the `lib/deleteCobble.ts` action and match `deleteOne` on `{ _id, userId }` (lines 12–14).
5. **Reads** — per-user listing: `find({ userId }).limit(20)` in `lib/getCobbles.ts:10` if cairn should be per-user (or keep `find({})` if the shared gallery is the intent); optionally an ownership check in `lib/getCobble.ts`.
6. **Backfill** — existing docs have no owner; a one-time migration would need to assign a default user (or treat them as public) before enforcement.
7. **Client** — no UX changes required for the existing gates (`CobbleList.tsx:92` already hides delete from guests; both editors already require a logged-in user to save, 06b §1.5); the new constraint is entirely server-side.

## 7.5 The two coexisting persistence paths

The app is all App Router for pages, yet persistence is split across **three transport styles** (details and the 7-point migration plan are in 05-api-routes.md — this is just orientation):

| Path | Used for | Style |
|---|---|---|
| `pages/api/addCobble.js`, `pages/api/editCobble.js` | the two **writes** | legacy Pages Router JS routes, `fetch`-ed from client components (`SandEditor.tsx:76`, `SandEditorLoaded.tsx:92`) |
| `lib/getCobble.ts`, `lib/getCobbles.ts` | the two **reads** | plain TS modules imported directly by async RSC pages |
| `lib/deleteCobble.ts` | the **delete** | `"use server"` action imported by a client component (`CobbleList.tsx:9`) |

The remaining three `pages/api` routes (`getCobble.js` — also broken, db `"sondages"`, `getCobbles.js`, `deleteCobble.js`) are **dead orphaned duplicates** of the `lib/` helpers; nothing fetches them. All seven files share the same `lib/mongodb.ts` singleton and target db `"cobble"` / collection `"cobbles"` (except the broken one), so the split is a style inconsistency, not a data split.
# 8. Auth (Clerk)

Clerk is the only auth system. Versions: `@clerk/nextjs ^4.29.6`, `@clerk/themes ^1.7.9` (`package.json:12–13`). No `@clerk/clerk-react` imports anywhere (transitive only). **9 files** touch Clerk, all via `@clerk/nextjs` (plus `@clerk/themes` in the two layouts). Full symbol inventory: `authMiddleware`, `ClerkProvider`, `SignIn`, `SignUp`, `UserButton`, `useUser`, and `dark` (theme) — nothing else from Clerk is imported project-wide (verified by grep).

## 8.1 Provider setup — `app/layout.tsx`

`app/layout.tsx` (34 lines) is the **active** root layout (Next.js only recognizes `layout.tsx`; the filename `layoutWorkaround.tsx` is not picked up — dead code, see below).

```tsx
    <ClerkProvider appearance={{baseTheme: dark}}>
      <html lang="en" className='dark h-full'>
        <head>
        </head>
        <body className={inter.className + ' ' + 'h-full'}>
          <Providers>
            {children}
          </Providers>
          <Analytics />
        </body>
      </html>
    </ClerkProvider>
```

- **Exact props**: `appearance={{baseTheme: dark}}` only — `dark` is imported from `@clerk/themes` (`app/layout.tsx:3`). **No** `publishableKey`, `afterSignInUrl`, `afterSignUpUrl`, `publishableKeyForTesting`, etc.
- **Where it sits**: outermost element of the tree — wraps `<html>`/`<body>`/`<Providers>` (lines 21–32). Everything else in the app (including `<Navigation />` via `app/template.tsx:16` and all pages) is inside it.
- **What it reads**: the SDK env vars `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (client) + `CLERK_SECRET_KEY` (server). Verified: **no** `process.env.NEXT_PUBLIC_CLERK*` / `process.env.CLERK*` reference exists anywhere in app source — the keys are consumed entirely inside the Clerk SDK.
- Rest of the layout: Inter font (`:8`), `metadata.title = 'Cobbles'` (`:10–13`), `<Analytics />` from `@vercel/analytics/react` (`:29`).

**Dead duplicate — `app/layoutWorkaround.tsx` (42 lines, never rendered):** near-identical root layout (`app/layoutWorkaround.tsx:22` `<ClerkProvider appearance={{ baseTheme: dark }}>` with the same `dark` import from `@clerk/themes`, line 7). Diffs: `title: 'COBBLE2'` (`:12`), a gradient bar div (`:28`), renders `<Navigation />` itself (`:30`) instead of via `template.tsx`, wraps children in the dead `ClientLayout` (`:32`), and has `<Providers>` commented out (`:29, :36`). Because Next.js only loads `layout.tsx` as the root layout, this file is inert — its `ClerkProvider` mount is never active. (Flagged in 01-overview and 04-routing; do not treat it as live code.)

## 8.2 Middleware config — `middleware.ts`

Root `middleware.ts` (17 lines) — full detail in 04-routing.md §4.3; here just the auth-relevant summary:

- `export default authMiddleware({ publicRoutes: ['/', '/cairn', '/editor', '/editor/:id'] })` (`middleware.ts:6–13`), matcher `["/((?!.+\\.[\\w]+$|_next).*)", "/", "/(api|trpc)(.*)"]` (`:16`, trpc entry vestigial).
- **Effect**: `/`, `/cairn`, `/editor`, `/editor/:id` are public (guests allowed); everything else matched is **protected** — i.e. all `/api/*` routes and, technically, `/sign-in/*` + `/sign-up/*` (harmless: the middleware's redirect target for unauthenticated visitors is the default sign-in URL `/sign-in` itself, so they land on the sign-in UI — no loop; see 04-routing §4.3).
- On protected routes the middleware redirects unauthenticated requests to sign-in; authenticated requests pass through with the session visible to `useUser()` (client) — and to `auth()`/`getAuth()` (server), **except nobody calls those server-side (8.4)**.

## 8.3 Components used

### `SignIn` — `app/sign-in/[[...sign-in]]/page.tsx` (full file, 8 lines)

```tsx
import { SignIn } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="flex justify-center items-center pb-16">
      <SignIn />
    </div>
  );
}
```

### `SignUp` — `app/sign-up/[[...sign-up]]/page.tsx` (full file, 8 lines)

```tsx
import { SignUp } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="flex justify-center items-center pb-16">
      <SignUp />
    </div>
  );
}
```

Both are bare server components wrapping the Clerk widget in a centered flex div — no props, no custom appearance (the `ClerkProvider` `baseTheme: dark` applies), no `afterSignInUrl`/`afterSignUpUrl`.

### `UserButton` — `components/Navigation.tsx`

```tsx
// components/Navigation.tsx:2 (import), :9 (hook), :31 (render)
import { UserButton, useUser } from '@clerk/nextjs';
...
const { user, isLoaded } = useUser();
...
<NavbarContent justify="end">
  {!!isLoaded && !!user && <UserButton afterSignOutUrl='/' />}
  <p className="hidden xs:block font-bold text-slate-300 pt-1">COBBLES</p>
</NavbarContent>
```

- **Exact props**: `afterSignOutUrl='/'` only (line 31). No `afterSignInUrl`/`afterSignUpUrl`/`signInUrl`/`signUpUrl` props.
- **Gate**: `!!isLoaded && !!user` — the avatar button is **hidden entirely for guests**; during the initial Clerk load (`isLoaded === false`) it is also hidden (no placeholder rendered).
- The rest of the navbar is three `TransitionLink`s — Home `/` (`:21`), Editor `/editor` (`:24`), Collection `/cairn` (`:27`). **There is no sign-in link or button in the navigation.**

### `useUser` in `components/CobbleList.tsx` (160 lines)

- `import { useUser } from '@clerk/nextjs';` (`:8`); `const { user, isLoaded } = useUser();` (`:31`).
- Gate at `:92`: `{(!!isLoaded && !!user) ?` — when signed in, each card renders title + preset `Chip` + **delete `Button`** (`:108–115`, `onClick={() => onClickDeleteCobble(cobble._id)}`, calls the `"use server"` action `lib/deleteCobble.ts` via `:33–35`) + "open" `Link` to `/editor/{_id}` (`:116–127`). When **not** signed in, the card renders only title + preset chip inside a link (`:130–142`) — **no delete control**.
- No confirmation, loading state, or try/catch around the delete (07-data.md §7.3).

### `useUser` in `components/SandEditor.tsx` (356 lines — save gating only; rest covered in 06b)

- `import { useUser } from '@clerk/nextjs';` (`:10`); `const { user, isLoaded } = useUser();` (`:69`).
- `saveCobble` guard at `:73`: `if (!!title && (!!isLoaded && !!user))` → POST `/api/addCobble` (`:76`); `else if (!title)` → error `"A title is required"` (`:100`); `else` → error **`'Sorry, guests cannot save projects'`** (`:104`), cleared after 4 s. The save button itself (`:158–166`) is always rendered (disabled only while `saved`, `:165`).

### `useUser` in `components/SandEditorLoaded.tsx` (367 lines — save gating only; rest covered in 06b)

- `import { useUser } from '@clerk/nextjs';` (`:10`); `const { user, isLoaded } = useUser();` (`:84`).
- `saveCobble` guard at `:89`: `if (!!title && (!!isLoaded && !!user))` → POST `/api/editCobble?id=` (`:92`); same two error branches: `"A title is required"` (`:116`), **`'Sorry, guests cannot save projects'`** (`:120`). Save button always rendered (`:174–181`, disabled while `saved`, `:180`).

### Not used (verified by grep — zero matches in any `.ts`/`.tsx`/`.js` source file)

- `SignedIn` / `SignedOut` — **no usage anywhere**.
- `SignInButton` / `SignUpButton` — **no usage anywhere** (relevant to §8.7).
- No other Clerk components (no `UserProfile`, `OrganizationSwitcher`, `ClerkLoaded`, etc.).

## 8.4 Server-side helpers used: **none**

Grep of all `@clerk/nextjs` imports project-wide yields exactly these symbols:

| File | Line | Symbols |
|---|---|---|
| `middleware.ts` | 1 | `authMiddleware` |
| `app/layout.tsx` | 2 | `ClerkProvider` |
| `app/layoutWorkaround.tsx` | 6 | `ClerkProvider` (dead file) |
| `app/sign-in/[[...sign-in]]/page.tsx` | 1 | `SignIn` |
| `app/sign-up/[[...sign-up]]/page.tsx` | 1 | `SignUp` |
| `components/Navigation.tsx` | 2 | `UserButton`, `useUser` |
| `components/CobbleList.tsx` | 8 | `useUser` |
| `components/SandEditor.tsx` | 10 | `useUser` |
| `components/SandEditorLoaded.tsx` | 10 | `useUser` |

(`@clerk/themes` adds only `dark`, in `app/layout.tsx:3` and `app/layoutWorkaround.tsx:7`.)

**`auth()`, `currentUser()`, `getAuth()` are imported and called nowhere** — no API route (`pages/api/*.js`), no server action (`lib/deleteCobble.ts`), no RSC page inspects the session server-side. Consequence: all three write paths (`addCobble`, `editCobble`, `deleteCobble`) know nothing about the user; the only server-side enforcement is the middleware's anonymous-request redirect, and there are no ownership checks of any kind (ownership gap documented in 05-api-routes.md and 07-data.md §7.4 — including the 7-point plan to add `userId` + server-side `auth()`; not repeated here).

## 8.5 Where login state gates behavior

| UI element | file:line | Gate condition | What changes for guests |
|---|---|---|---|
| `UserButton` (avatar menu) | `components/Navigation.tsx:31` | `!!isLoaded && !!user` | Hidden entirely (also hidden during Clerk load) |
| Delete button on cairn cards | `components/CobbleList.tsx:92` (button `:108–115`) | `!!isLoaded && !!user` | Card shows only title + preset chip + "open" link (`:130–142`); no delete control |
| Save button (new cobble, `/editor`) | `components/SandEditor.tsx:73` (button `:158–166`) | `!!title && (!!isLoaded && !!user)` | Button stays enabled; click with a title shows error `'Sorry, guests cannot save projects'` (`:104`) |
| Save button (loaded cobble, `/editor/[id]`) | `components/SandEditorLoaded.tsx:89` (button `:174–181`) | `!!title && (!!isLoaded && !!user)` | Same: error `'Sorry, guests cannot save projects'` (`:120`) |
| Pages `/`, `/cairn`, `/editor`, `/editor/[id]` | `middleware.ts:7–12` (`publicRoutes`) | public | Readable by guests (cairn list = global gallery, no per-user filter — 07-data.md §7.4) |
| All `/api/*` routes | `middleware.ts` matcher `:16` | protected (anonymous → redirect) | Unauthenticated `fetch` from a signed-out browser is blocked by the middleware; **but** any valid session passes with no per-user/ownership check (05, 07) |
| Server action `deleteCobble` | `lib/deleteCobble.ts` (via `CobbleList.tsx:9`) | middleware-only | Action performs no `auth()`; only the client hides the button |

Note the asymmetry: guests are blocked from *saving* by a client-side message (the server would accept the POST if the middleware let it through — which it doesn't, for anonymous requests) and from *deleting* by a hidden button; signed-in users face no ownership restrictions at all.

## 8.6 Env var names

Live (consumed by the Clerk SDK, never referenced in app source — verified by grep):

| Var | Consumed by |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `ClerkProvider` (client) / SDK |
| `CLERK_SECRET_KEY` | `authMiddleware` / SDK (server) |

Dead (in `.env.local`, consumed by nothing — documented in 13-config-env.md, not re-verified here): `NEXT_PUBLIC_CLERK_SIGN_IN_URI`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, `NEXI_PUBLIC_CLERK_AFTER_SIGN_IN_URL` (⚠️ typo: `NEXI` not `NEXT`), `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL`. Because none of the URI vars are read by the SDK in this codebase, post-sign-in/out navigation relies on Clerk defaults plus the one explicit prop `afterSignOutUrl='/'` (`Navigation.tsx:31`).

## 8.7 Sign-in / sign-up flow — **guests have no visible entry point**

- The sign-in page exists at `/sign-in/[[...sign-in]]` (8.3) and sign-up at `/sign-up/[[...sign-up]]`; both are rendered by Clerk widgets with no props.
- **How a guest reaches sign-in: only by typing the URL.** Verified by grep — **zero** occurrences of `sign-in`/`sign-up` in any source file's content: no `Link`/`href` to `/sign-in` or `/sign-up` anywhere, and no `SignInButton`/`SignUpButton` component used. `Navigation.tsx` is the only chrome, and its right side contains just `UserButton` (visible only **when already signed in**, `:31`) plus the static "COBBLES" label (`:32`).
- **UX finding**: a guest browsing `/` → `/editor` → `/cairn` sees no sign-in affordance at all. They can create and edit freely in the editor, then hit `'Sorry, guests cannot save projects'` on save — with no button, link, or message pointing them to `/sign-in`. Sign-up is equally unreachable. (Candidate for §18 gotchas / §17 recipe "add a guest sign-in entry point".)
- The one accidental "on-ramp": hitting any protected route (there are none in practice — every user-facing page is public) would redirect to the sign-in URL; as shipped, nothing in the app ever triggers that path for a guest.
# 9. Collection page (cairn)

The `/cairn` route is the "collection" wall — a gallery of stored cobbles. Two files implement it: `app/cairn/page.tsx` (27 lines, async RSC) and `components/CobbleList.tsx` (160 lines, `"use client"`). No other file references this route's data (nav link to `/cairn` is `components/Navigation.tsx:27`, 08-auth §8.3).

## 9.1 What it lists

- **All stored cobbles, capped at 20** — `lib/getCobbles.ts:10` is `db.collection("cobbles").find({}).limit(20).toArray()`: **no sort, no skip, no pagination, no user filter** (07-data.md §7.3 — "the cairn wall shows the **oldest** 20 cobbles; anything beyond 20 is silently unreachable").
- **Public global gallery**: `/cairn` is in the middleware `publicRoutes` (guests allowed, 08-auth §8.2), and the query has no ownership predicate (07-data.md §7.4). Every visitor — signed in or not — sees the same 20 docs.
- Docs are the 5-field cobble shape `{title, preset, files, activeFile?, resizeValue}` + `_id` (07-data.md §7.2).

## 9.2 How it fetches

Async server component → `getCobbles()` (plain TS module, imported directly — no HTTP hop; 07-data.md §7.5) → **JSON deep-copy** to string-ify the MongoDB `ObjectId` into a string `_id` → render `<CobbleList cobbles={...} />`, or a bare `<p>` empty state. No `searchParams`, no `metadata`, no `loading.tsx`, no error boundary in `app/cairn/` — a `getCobbles()` throw (e.g. Mongo down) surfaces as Next.js's default RSC error page.

**Full file — `app/cairn/page.tsx` (27 lines, verbatim):**

```tsx
import CobbleList from '@components/CobbleList';
import { CobbleServer } from '@components/SandEditorLoaded';
import getCobbles from '@lib/getCobbles';



export default async function Cairn() {
  const cobblesRaw: unknown[] = await getCobbles();

  const cobbles: CobbleServer[] = JSON.parse(JSON.stringify(cobblesRaw));

  if (!cobbles.length) {
    return (
      <p>no cobble thrown yet...</p>
    )
  }


  return (
    <>
      <CobbleList cobbles={cobbles} />
    </>
  );


}
```

Line notes: L8 async RSC; L9 `getCobbles()`; L11 deep-copy (same pattern as `app/editor/[id]/page.tsx:14`); L13–16 empty state, exact text `no cobble thrown yet...`; L20–24 the only render path, a fragment wrapping `<CobbleList>`.

## 9.3 CobbleList anatomy

`components/CobbleList.tsx` — `"use client"` (L1). Imports: NextUI `Button, Card, CardFooter, Chip` (L2 — **`CardFooter` is imported but never used**), `SandPreview` (L4), `CobbleServer` type from `SandEditorLoaded` (L5), `motion` from `framer-motion` (L6), `Link` from `next/link` (L7), `useUser` from `@clerk/nextjs` (L8), the `"use server"` action `deleteCobble` from `@lib/deleteCobble` (L9).

- **Props**: `type CobbleListProps = { cobbles?: CobbleServer[] }` (L11–13) — `cobbles` is optional; guarded by `!!cobbles &&` (L54), so an undefined prop renders an empty fragment.
- **Container** (L55–60): `motion.div` with `containerVariants` (L38–49 — fade `opacity 0→1`, `easeOut`, 0.6 s; applied L55–58). Grid classes, **exact** (L59):
  ```
  " p-4 mb-auto overflow-auto grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
  ```
  1 col → 2 at `sm` → 3 at `md` → 4 at `lg`; `gap-6`, `p-4`, scrollable (`overflow-auto`), `mb-auto`.
- **Per-card wrapper** (L64–71): `motion.div` with `custom={id}` and **`key={id + cobble.title}`** (L66 — index + title, not `_id`; unstable key if list order changes). The per-card `initial`/`animate`/`variants` props are **commented out** (L67–69), so the `cardVariants` object (L16–28: `y: -100 → 0`, staggered `delay: id / 10`) is **defined but never used** — cards have no entrance animation; only the container fades in.
- **NextUI `Card`** (L72–77): `className="w-full cursor-default"`, `isFooterBlurred={true}`, `radius="lg"`. No `CardBody`/`CardFooter` children — content is laid out manually.
- **Title overlay** (L79–89): `motion.div` (with `layout`) — **`absolute bottom-0 z-10`**, i.e. the title bar floats at the *bottom* of the card over the preview: `className="flex wrap flex-col justify-between items-start rounded-2xl py-2 px-4 m-1.5 w-full shadow-medium absolute bottom-0 z-10 bg-gradient-to-r from-primary-100 to-black backdrop-blur-sm"`, `style={{ width: 'calc(100% - 12px)' }}` (offsets the `m-1.5` = 6 px per side). A `whileHover` height-change block is commented out (L84–87).
- **Clerk gate** (L92): `{(!!isLoaded && !!user) ?` — signed-in vs guest card variants:

| Variant | Lines | Content |
|---|---|---|
| **Signed in** | L94–128 | `<div>` row (L95, `flex w-full justify-between items-start pb-3`): `h4` title (L96, `text-white/50 drop-shadow-sm mr-1`) + preset `Chip` (L97–106: `classNames.content = " text-tiny text-white/60"`, `radius="full"`, `size="sm"`, `variant="flat"`, text `{cobble.preset}`). Then a **delete `Button`** (L108–115: `color="danger"`, `variant="ghost"`, `size="sm"`, `radius="full"`, `className="px-4 w-full mt-auto"`, `onClick={() => onClickDeleteCobble(cobble._id)}`), then an **open `Link`** (L116–127: `className="w-full mt-3"`, `href={'/editor/' + cobble._id}`) wrapping a `Button` (L120–126: `color="primary"`, `variant="ghost"`, `size="sm"`, `radius="full"`, `className="px-4 w-full"`, text `open`). The title row is **plain, not a link**. |
| **Guest** | L130–142 | A single `Link` (`href={'/editor/' + cobble._id}`, `className='flex w-full justify-between items-start'`) wrapping the same `h4` title + preset `Chip` (identical Chip styling, L132–141). **No delete button, no separate open button** — the whole title/chip row is the link. |

  Gate semantics per 08-auth §8.5: hidden while Clerk loads (`isLoaded === false`) too — during load the guest variant renders.
- **`<SandPreview>`** (L147–150): one **live, read-only Sandpack preview per card** — `<SandPreview cobble={cobble} disabled={true} />`. `SandPreview` (49 lines; fully documented in 06a §4) mounts a full `SandpackProvider` (template + dependencies + externalResources from `presets[cobble.preset]`, files from `cobble.files`, `theme="dark"`) wrapping `SandpackLayout` → `SandpackPreview` (no refresh button, no "open in CodeSandbox"). The `disabled` prop is declared but never read inside `SandPreview` (06a §4). **Perf implication: up to 20 independent Sandpack providers/iframes on one page** — each boots its own bundling/preview runtime; this is the dominant cost of `/cairn`, and it is why the 20-doc cap in `getCobbles.ts` matters.
- **Card order inside `Card`**: overlay `motion.div` first (L79), `<SandPreview>` second (L147) — the preview fills the card, the gradient title bar overlays its bottom edge.

**Verbatim card structure — `CobbleList.tsx` L63–154 (the `map` body):**

```tsx
              <motion.div
                custom={id}
                key={id + cobble.title}
                // initial="init"
                // animate="anim"
                // variants={cardVariants}
                className="w-full"
              >
                <Card
                  className="w-full cursor-default"

                  isFooterBlurred={true}
                  radius="lg"
                >

                  <motion.div
                    className="flex wrap flex-col justify-between items-start rounded-2xl py-2 px-4 m-1.5 w-full shadow-medium absolute bottom-0 z-10 bg-gradient-to-r from-primary-100 to-black backdrop-blur-sm"
                    style={{
                      width: 'calc(100% - 12px)',
                    }}
                    // whileHover={{
                    //   height: '270px',
                    //   // transition: { type: 'tween', duration: 0.25, }
                    // }}
                    layout
                  >


                    {(!!isLoaded && !!user) ?

                      <>
                        <div className='flex w-full justify-between items-start pb-3'>
                          <h4 className="text-white/50 drop-shadow-sm mr-1">{cobble.title}</h4>
                          <Chip
                            classNames={{
                              content: " text-tiny text-white/60",
                            }}
                            radius="full"
                            size="sm"
                            variant="flat"
                          >
                            {cobble.preset}
                          </Chip>
                        </div>
                        <Button
                          className="px-4 w-full mt-auto"
                          color="danger"
                          onClick={() => onClickDeleteCobble(cobble._id)}
                          radius="full"
                          variant="ghost"
                          size="sm"
                        >delete</Button>
                        <Link
                          className="w-full mt-3"
                          href={'/editor/' + cobble._id}
                        >
                          <Button
                            className="px-4 w-full"
                            color="primary"
                            radius="full"
                            variant="ghost"
                            size="sm"
                          >open</Button>
                        </Link>
                      </> :

                      <Link href={'/editor/' + cobble._id} className='flex w-full justify-between items-start'>
                        <h4 className="text-white/50 drop-shadow-sm mr-1">{cobble.title}</h4>
                        <Chip
                          classNames={{
                            content: " text-tiny text-white/60",
                          }}
                          radius="full"
                          size="sm"
                          variant="flat"
                        >
                          {cobble.preset}
                        </Chip>
                      </Link>
                    }
                  </motion.div>


                  <SandPreview
                    cobble={cobble}
                    disabled={true}
                  />

                </Card>
              </motion.div>
```

## 9.4 Delete / edit flows

**Delete** (signed-in cards only):

```
CobbleList.tsx:111  onClick={() => onClickDeleteCobble(cobble._id)}
CobbleList.tsx:33-35  const onClickDeleteCobble = async (id: string) => { await deleteCobble(id) }
lib/deleteCobble.ts   "use server" action:
  :12-14  db.collection("cobbles").deleteOne({ _id: new ObjectId(id) })
  :16     revalidatePath('/cairn')
  :18     returns the {acknowledged, deletedCount} result (client ignores it)
```

- The action does **no `auth()`** — only the Clerk middleware blocks anonymous invocations; any signed-in user can delete any cobble (no ownership check; 07-data.md §7.4, 08-auth §8.5).
- **No client-side removal, no confirm dialog, no loading state, no `try/catch`** — a failed delete is an unhandled promise rejection in the client console (07-data.md §7.3, verbatim action in 07-data.md §7.3).
- Success path: `revalidatePath('/cairn')` drops the page's server cache → Next.js re-renders the RSC → `getCobbles()` runs again → the deleted card is simply absent from the new list. There is no optimistic UI.

**"Edit" = open link**: there is **no inline edit** on `/cairn`. The open `Link` (signed-in: L116–127; guest: the whole title row L130–142) navigates to `/editor/{_id}` → `app/editor/[id]/page.tsx` (RSC, `getCobble(params.id)` + deep-copy) → `<SandEditorLoaded cobble={...} />` (06b). Save-back goes through the legacy `POST /api/editCobble?id=` (05, 06b) — the cairn page itself never writes.

## 9.5 Notes for a code-less assistant

- **Adding sort/pagination**: touch three places — `lib/getCobbles.ts:10` (add `.sort()` / `skip`+`limit` with params; note docs have **no timestamps** to sort by — only `_id`/insertion order, 07-data.md §7.2), `app/cairn/page.tsx` (read `searchParams`, pass through), `components/CobbleList.tsx` (pagination UI). The 20-cap is hardcoded in the lib, not in the page.
- **Adding a per-user view**: docs store **no user id** (07-data.md §7.2/§7.4) — you'd first add `userId` at write time (`pages/api/addCobble.js`) and backfill, then filter in `lib/getCobbles.ts:10`, and resolve the session **server-side** with `auth()` from `@clerk/nextjs` in the RSC page (`app/cairn/page.tsx`) — no server-side Clerk helper is used anywhere today (08-auth §8.4). The client's `useUser` is not a trustworthy source.
- **Page cost is Sandpack**: N cards = N `SandpackProvider`s + N preview iframes (L147–150). Any change that increases cards per page (pagination) multiplies this. `SandPreview` quirks (unguarded `presets[cobble.preset]` lookup throws for commented-out preset keys `next`/`next-ts`/`html-css`, `theme="dark"` string not `nightOwl`, unused `disabled` prop) are in 06a §4 — a bad doc can take the whole cairn page down via the RSC error boundary.
- **Stale/unused code in CobbleList**: `cardVariants` (L16–28) unused; `CardFooter` import (L2) unused; commented-out `whileHover` (L84–87) and card-animation props (L67–69).
- **Keys**: per-card `key={id + cobble.title}` (L66) — index-based; reordering/inserting the list re-keys cards. Prefer `cobble._id` if touching the map.
- **Layout quirk**: the title/chip/delete/open bar is `absolute bottom-0 z-10` *over* the preview (L80), so interactive controls sit on top of the live preview; the signed-in title row is not a link, the guest one is.
- **Empty state** is a bare `<p>` with no styling (cairn page L13–16); there is no distinction between "zero cobbles" and "fetch failed".
- **Types**: `CobbleServer` is imported from the *client* component `components/SandEditorLoaded.tsx:26–35` (code smell already flagged in 07-data.md §7.4) — moving types to `lib/` would decouple the RSC page from a client module.
# 10. NextUI/HeroUI inventory

**Header note.** The repo uses `@nextui-org/react ^2.1.13` ONLY — **zero `@heroui/*` imports** anywhere (pre-rename). 8 files reference `@nextui-org` (7 TSX + `tailwind.config.js`), 16 distinct symbols. Tailwind plugin: `nextui({ prefix: 'cobbles' })`.

⚠️ **node_modules drift (observation, flag for §18):** committed `package-lock.json` pins `@nextui-org/react 2.1.13` and contains **zero** `@heroui` entries, but the on-disk `node_modules/` contains **no `@nextui-org/` directory at all** and a full set of `@heroui/*` 2.4.x packages (e.g. `@heroui/system 2.4.23`) plus `framer-motion 12.23.24` (package.json says `^10.16.4`). As checked out, `import ... from '@nextui-org/react'` would not resolve — the local install is out of sync with the lockfile. All facts below are from the source code, which targets 2.1.13.

## 10.1 Component table (all 16 symbols)

| Component | Import sites (file:line) | Usages | Props/variants at each usage site |
|---|---|---|---|
| `Button` | `components/CobbleList.tsx:2`, `components/PresetDropdown.tsx:2`, `components/SandEditor.tsx:7`, `components/SandEditorLoaded.tsx:7` | **9** | See §10.2 (exhaustive list) |
| `Card` | `components/CobbleList.tsx:2` | 1 | `CobbleList.tsx:72-77` — `className="w-full cursor-default"`, `isFooterBlurred={true}`, `radius="lg"` |
| `CardFooter` | `components/CobbleList.tsx:2` | **0 — imported, never used** | (dead import; see §10.6) |
| `Chip` | `components/CobbleList.tsx:2` | 2 | `CobbleList.tsx:97-106` and `:132-141` — `classNames={{content: " text-tiny text-white/60"}}`, `radius="full"`, `size="sm"`, `variant="flat"`; children = `{cobble.preset}` |
| `Dropdown` | `components/PresetDropdown.tsx:2` | 1 | `PresetDropdown.tsx:36` — no props |
| `DropdownTrigger` | `components/PresetDropdown.tsx:2` | 1 | `PresetDropdown.tsx:37` — no props (wraps the trigger Button) |
| `DropdownMenu` | `components/PresetDropdown.tsx:2` | 1 | `PresetDropdown.tsx:47` — `aria-label="Select preset"`, `items={options}`, `onAction={onSelect}`; render-prop children |
| `DropdownItem` | `components/PresetDropdown.tsx:2` | 1 | `PresetDropdown.tsx:49-53` — `key={(item as Option).name}`; children = preset name (text only, **no icons**) |
| `Input` | `components/SandEditor.tsx:7`, `components/SandEditorLoaded.tsx:7` | **4** | See §10.2 |
| `Link` | `components/Navigation.tsx:3` | **0 — imported, never used** | All 3 nav items use `TransitionLink` (`Navigation.tsx:21,24,27`), not NextUI `Link` (dead import) |
| `Navbar` | `components/Navigation.tsx:3` | 1 | `Navigation.tsx:13-18` — `className="--navbar-height:3rem bg-gradient-to-r from-primary-100 sm:px-2"`, `position="static"`, `isBlurred={true}`, `maxWidth="full"` |
| `NavbarContent` | `components/Navigation.tsx:3` | 2 | `Navigation.tsx:19` — `className="sm:flex gap-4"`, `justify="start"`; `Navigation.tsx:30` — `justify="end"` |
| `NavbarItem` | `components/Navigation.tsx:3` | 3 | `Navigation.tsx:20, 23, 26` — no props; each wraps a `TransitionLink` (Home / Editor / Collection) |
| `Tabs` | `components/FileTabs.tsx:2` | 1 | `FileTabs.tsx:19-26` — `classNames={{panel:'flex flex-col grow', tabList:'px-0'}}`, `size="sm"`, `variant="underlined"` — **DEAD FILE, no importers** |
| `Tab` | `components/FileTabs.tsx:2` | 1 | `FileTabs.tsx:30` — `key={index} title={item.title}` — **DEAD FILE, no importers** |
| `NextUIProvider` | `app/providers.tsx:3` | 1 | `app/providers.tsx:7` — `className="h-full w-full flex"`, no `theme` prop |

## 10.2 Button — every instance (9)

| # | File:line | Exact props | Notes |
|---|---|---|---|
| 1 | `components/CobbleList.tsx:108-115` | `className="px-4 w-full mt-auto"` `color="danger"` `onClick={() => onClickDeleteCobble(cobble._id)}` `radius="full"` `variant="ghost"` `size="sm"` | text `delete`; signed-in card only |
| 2 | `components/CobbleList.tsx:120-126` | `className="px-4 w-full"` `color="primary"` `radius="full"` `variant="ghost"` `size="sm"` | text `open`; wrapped in next/link `<Link className="w-full mt-3" href={'/editor/' + cobble._id}>` |
| 3 | `components/PresetDropdown.tsx:38-45` | `className="opacity-65"` `variant="flat"` `size="sm"` `radius="full"` | text `{!!selected ? selected : 'Select preset'}`; the DropdownTrigger button |
| 4 | `components/SandEditor.tsx:158-166` | `className="px-4"` `color="primary"` `onClick={saveCobble}` `radius="full"` `variant="flat"` `size="sm"` `disabled={saved}` | text `{!!saved ? <span><Loader />{` `}</span> : 'save cobble'}`; **nested inside `Input endContent`** (L157) |
| 5 | `components/SandEditor.tsx:197-204` | `className="px-6 opacity-90"` `color="danger"` `onClick={() => deleteActiveFile()}` `radius="full"` `variant="ghost"` `size="sm"` | text `delete active file`; in AnimatePresence "viewer" slot |
| 6 | `components/SandEditor.tsx:208-215` | `className="ml-0 xs:ml-3 mt-3 xs:mt-0 px-6 w-32"` `color="default"` `onClick={showNewFileInput ? saveNewFile : addNewFile}` `radius="full"` `variant="ghost"` `size="sm"` | text `{showNewFileInput ? 'save new file' : 'add new file'}` |
| 7 | `components/SandEditorLoaded.tsx:174-181` | `color="primary"` `onClick={saveCobble}` `radius="full"` `variant="flat"` `size="sm"` `disabled={saved}` | **no `className`** (differs from #4); text as #4; nested in `Input endContent` (L173) |
| 8 | `components/SandEditorLoaded.tsx:212-219` | `className="px-6 opacity-90"` `color="danger"` `onClick={() => deleteActiveFile()}` `radius="full"` `variant="ghost"` `size="sm"` | text `delete active file` |
| 9 | `components/SandEditorLoaded.tsx:223-230` | `className="ml-0 xs:ml-3 mt-3 xs:mt-0 px-6 w-32"` `color="default"` `onClick={showNewFileInput ? saveNewFile : addNewFile}` `radius="full"` `variant="ghost"` `size="sm"` | text as #6 |

Prop vocabulary in play: `color` ∈ {`primary`, `danger`, `default`}; `variant` ∈ {`flat`, `ghost`}; `size="sm"` (all 9); `radius="full"` (all 9); `disabled` (2: #4, #7); `onClick` (8 — #2 has none, it's the link); `className` (8 — #7 has none). No `isLoading`, `auto`, `isIconOnly`, `startContent`/`endContent` on Button, no `as` prop anywhere.

## 10.3 Input — every instance (4)

| # | File:line | Exact props | Notes |
|---|---|---|---|
| 1 | `components/SandEditor.tsx:150-168` | `color="primary"` `radius="full"` `size="md"` `value={title}` `placeholder="new cobble"` `onValueChange={(title: string) => setTitle(title)}` `endContent={<Button …>}` (the save button, #4 above) | title input, controlled |
| 2 | `components/SandEditor.tsx:179-189` | `className="text-default-500"` `color="default"` `radius="full"` `size="sm"` `value={newFileName}` `placeholder="newFileName.txt"` `onValueChange={(newName: string) => setNewFileName(newName)}` `variant="bordered"` `disabled={!showNewFileInput}` | new-file input; `text-default-500` is a **NextUI theme token** (see §10.5) |
| 3 | `components/SandEditorLoaded.tsx:166-183` | `color="primary"` `radius="full"` `size="md"` `value={title}` `placeholder="new cobble"` `onValueChange={(title: string) => setTitle(title)}` `endContent={<Button …>}` (#7 above) | title input, controlled |
| 4 | `components/SandEditorLoaded.tsx:194-204` | `className="text-default-500"` `color="default"` `radius="full"` `size="sm"` `value={newFileName}` `placeholder="newFileName.txt"` `onValueChange={(newName: string) => setNewFileName(newName)}` `variant="bordered"` `disabled={!showNewFileInput}` | new-file input |

Vocabulary: `color` ∈ {`primary`, `default`}; `size` ∈ {`md` (titles), `sm` (new-file)}; `radius="full"` (all); `variant="bordered"` (only #2/#4); `disabled` (only #2/#4); `endContent` (only #1/#3); `value`+`onValueChange` controlled (all). No `label`, `placeholder` icons, `clearButton`, `errorMessage`, `isRequired`, `type="password"` etc.

## 10.4 Dropdown, Navbar, Card/Chip, Tabs structures

**Dropdown — `components/PresetDropdown.tsx:36-56` (full structure):**
`<Dropdown>` → `<DropdownTrigger>` → trigger `Button` (#3 above) → `</DropdownTrigger>`; `<DropdownMenu aria-label="Select preset" items={options} onAction={onSelect}>` → render-prop `(item) => <DropdownItem key={(item as Option).name}>{(item as Option).name}</DropdownItem>`. `items` = 11 preset names from `constants/presets.ts` (mapped at `PresetDropdown.tsx:23-30` to `{id, name}` options). Items render **text only — no icons**. `onAction` receives the selected item; wired to `onChangePreset` → `setPreset` in `SandEditor.tsx:323-325` / `SandEditorLoaded.tsx:332-334` (preset switch replaces the whole Sandpack file tree — see 06b). Dropdown open/close state is fully internal to NextUI.

**Navbar — `components/Navigation.tsx:13-34`:** `<Navbar className="--navbar-height:3rem bg-gradient-to-r from-primary-100 sm:px-2" position="static" isBlurred={true} maxWidth="full">` → `<NavbarContent className="sm:flex gap-4" justify="start">` with 3 × `<NavbarItem>` wrapping `TransitionLink` (Home `:21`, Editor `:24`, Collection `:27`) → `<NavbarContent justify="end">` with `{!!isLoaded && !!user && <UserButton afterSignOutUrl='/' />}` (Clerk) + `<p className="hidden xs:block font-bold text-slate-300 pt-1">COBBLES</p>`. **No `NavbarMenu`/`NavbarMenuItem`/`isMenuOpen`** — no responsive mobile menu; the only responsive behavior is `sm:flex` on the left content and `hidden xs:block` on the brand text.

**Card/Chip — `components/CobbleList.tsx:72-152`:** `<Card className="w-full cursor-default" isFooterBlurred={true} radius="lg">` → (a) `motion.div` overlay (L79-144, absolute bottom, gradient `from-primary-100 to-black`, `shadow-medium`, `backdrop-blur-sm`) containing title `h4` + `Chip` (#preset label) and, signed-in only, the delete `Button` (#1) + link-wrapped open `Button` (#2); (b) `<SandPreview cobble={cobble} disabled={true} />` (L147-150). `isFooterBlurred` is **inert here** because no `<CardFooter>` is rendered (dead import at `:2`).

**Tabs/Tab — `components/FileTabs.tsx:19-36` (DEAD):** `<Tabs classNames={{panel:'flex flex-col grow', tabList:'px-0'}} size="sm" variant="underlined">` → `{files.map(item => <Tab key={index} title={item.title}>{item.content}</Tab>)}`. **FileTabs has zero importers anywhere in the repo** (verified against 00-inventory §2 and a repo-wide grep) — it is dead code; nothing to reimplement, just delete the file.

## 10.5 Provider & theme setup

**`app/providers.tsx` (11 lines, full verbatim):**
```tsx
'use client'

import { NextUIProvider } from '@nextui-org/react';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NextUIProvider className="h-full w-full flex">
        {children}
    </NextUIProvider>
  )
}
```
Placement: `app/layout.tsx:6` imports `Providers` from `./providers`; `app/layout.tsx:21-32` renders `<ClerkProvider appearance={{baseTheme: dark}}>` → `<html lang="en" className='dark h-full'>` → `<body className={inter.className + ' h-full'}>` → `<Providers>` (L26) → `{children}`. `NextUIProvider` receives **no `theme` prop** — dark mode comes solely from the `dark` class on `<html>` (L22) + `darkMode: "class"` in the Tailwind config.

**`tailwind.config.js` (31 lines):**
- L1: `import {nextui} from "@nextui-org/react";`
- L5-10 content globs: `./pages/**/*.{js,ts,jsx,tsx,mdx}`, `./components/**/*`, `./app/**/*`, and L9 `./node_modules/@nextui-org/theme/dist/**/*.{js,ts,jsx,tsx}` (required so NextUI's theme-generated utility classes are emitted).
- L12-17 custom screens: `xs: 420px`, `sm: 540px`, `md: 768px`, `lg: 1024px` (non-standard — `xs`/`sm`/`md` are app overrides).
- L18-25 extends: `borderRadius.2xl: 14px`, `backdropBlur.sm: 3px`.
- L27: `darkMode: "class"`.
- L28-30: `plugins: [nextui({ prefix: 'cobbles' })]` — prefix is set but **never used** (zero `cobbles-*` classes in source, see §10.6).

**Theme customization: none.** No `createTheme` call anywhere (grep: 0 matches), no `NextUIProvider theme=` prop, no theme file. The app relies entirely on NextUI's default theme tokens (dark palette via `.dark`).

## 10.6 Hooks

**None.** Grep for `useDisclosure|useTooltip|usePopover|useOverlay|useListbox|useForm|usePagination|useImage|useAnimatedList|useAccordion|useBreadcrumbs|useCheckbox|useToggle` across `*.{ts,tsx}`: **zero matches**. All 16 imported symbols are components; no `@nextui-org/react` hooks are used.

## 10.7 Behavior-heavy components — what a custom Tailwind replacement must reimplement

| Component | Behavior the app currently relies on (from NextUI internals) |
|---|---|
| **Dropdown** (`PresetDropdown.tsx:36-56`) | The **only** behavior-heavy widget in use. NextUI provides: internal open/close state; menu rendered as a **portal** (overlay outside the trigger's DOM subtree, so it escapes `overflow`/`z-index` contexts); **keyboard navigation** (ArrowUp/Down, Home/End, Escape to close); **ARIA roles** (`role="menu"`/`role="menuitem"`, `aria-label` on the menu — the app passes `aria-label="Select preset"` at L47); close-on-outside-click; `items`+render-prop + `onAction` selection API. A custom version needs: controlled `isOpen` state, absolutely-positioned (or portaled) menu, focus management (move focus into menu, trap/return on close), arrow-key + Escape handling, `aria-expanded`/`aria-haspopup` on the trigger button, outside-click listener. The app passes no open/close props — everything is internal. |
| **Navbar** (`Navigation.tsx:13-34`) | Used in its **simplest configuration**: `position="static"` (no sticky/fixed behavior needed), `isBlurred={true}` (backdrop-blur), `maxWidth="full"`, `--navbar-height:3rem` height override. No `NavbarMenu`, no mobile toggle, no scroll behavior. A custom replacement is a plain `flex` header row with `backdrop-blur` + gradient + fixed height. Trivial. |
| **Modal** | **Not used** — verified: zero `Modal` imports in the repo (the only grep hits for the word are false positives inside `useSelectedLayoutSegment`/`onSelect`/`querySelector` identifiers). Nothing to reimplement. (Also verified unused: `Divider`, `Popover`, `Tooltip`, `Avatar`, `Select`, `Spinner`.) |
| **Tabs** (`FileTabs.tsx`) | **Dead file — no importers.** If it were alive, a custom replacement would need controlled `selectedKey`, arrow-key nav between tabs, ARIA `tablist`/`tab`/`tabpanel`. As it stands: delete the file, no reimplementation. |
| **Input** (4 sites, §10.3) | Controlled `value`/`onValueChange` (app-side state already exists), **focus ring** styling, `disabled` state, and the **`endContent` slot** (title inputs embed the save `Button` inside the input's right edge — L157/L173). A custom `<input>` needs: rounded-full pill styling, focus ring, disabled dimming, and an absolutely-positioned right slot for the save button (with matching right padding). No label/error/required behavior is used. |
| **framer-motion note** | `framer-motion ^10.16.4` is a **direct app dependency** used in 4 files (`CobbleList.tsx:6`, `SandEditor.tsx:8`, `SandEditorLoaded.tsx:8`, `TitleCursor.tsx:3` — `motion.div`, `AnimatePresence`, `Variants`). It is also a dependency of NextUI 2.x (used internally by Modal/Drawer/Accordion/Lightbox — **none of which are used here**); none of the 16 in-use components rely on framer-motion for their own animations (Dropdown/Navbar/Tabs/Chip/Button/Card/Input animate via CSS transitions). framer-motion therefore stays in `package.json` after NextUI removal. (Note: on-disk node_modules currently has framer-motion 12.23.24 — see header drift note.) |

## 10.8 Direct NextUI class / CSS variable / API references

Grep results across source (`*.{ts,tsx,js,jsx,css}`, excluding node_modules/.next):

| Pattern | Result |
|---|---|
| `--nextui-*` CSS variables | **Zero matches** in source |
| `rgb(var(` | Only the **app's own** create-next-app variables: `app/globals.css:21` (`rgb(var(--foreground-rgb))`, defined `:7-9`/`:14-16`) and `constants/presetFiles.ts:542,546,548,764` (inside preset bundle code strings — shipped as Sandpack file contents, not app styling). **No NextUI CSS vars referenced directly.** |
| `cobbles-` prefixed classes (the configured Tailwind prefix) | **Zero matches** in any TSX/JS/CSS — the prefix is set but never used |
| NextUI **internal** CSS var override | `Navigation.tsx:14` — `className="--navbar-height:3rem …"` (sets the Navbar's internal height variable via Tailwind arbitrary property syntax) |
| Tailwind utilities that **only exist because of the `nextui()` plugin** (theme tokens) | `text-default-500` — `SandEditor.tsx:180`, `SandEditorLoaded.tsx:195`; `from-primary-100` — `Navigation.tsx:14`, `CobbleList.tsx:80`; `from-primary-300 to-primary-400` — `TitleCursor.tsx:50`; `text-tiny` — `CobbleList.tsx:99, 134`; `shadow-medium` — `CobbleList.tsx:80`. These classes will stop being generated once the plugin is removed — each needs an explicit replacement. (`backdrop-blur-sm` at `CobbleList.tsx:80` is the app's own custom extension, `tailwind.config.js:22-24`, not a NextUI default.) |
| `classNames` prop (NextUI's per-part class API) | Exactly **3** usages: `FileTabs.tsx:20-23` — `{panel:'flex flex-col grow', tabList:'px-0'}` (dead file); `CobbleList.tsx:98-100` — `{content: " text-tiny text-white/60"}`; `CobbleList.tsx:133-135` — `{content: " text-tiny text-white/60"}` |

**Dead imports** (imported, never referenced in JSX): `CardFooter` (`CobbleList.tsx:2`) and `Link` (`Navigation.tsx:3`). Removing them is part of the replacement.

## 10.9 Suggested replacement order (simplest → hardest, based on actual code)

| # | Component | What's involved |
|---|---|---|
| 1 | **Chip** (2 sites, `CobbleList.tsx:97,132`) | Static pill: `rounded-full` + small flat bg + `text-tiny`-equivalent text size; fold the `classNames.content` values (`text-tiny text-white/60`) into the class list |
| 2 | **Button** (9 sites, §10.2) | Static + focus ring; map 3 colors (primary/danger/default) × 2 variants (flat/ghost) × `radius="full"` × `size="sm"`; handle `disabled` (2 sites) and the 2 buttons nested inside `Input endContent` (must move with the Input replacement) |
| 3 | **Card** (1 site, `CobbleList.tsx:72`) | Container: bordered box, `radius="lg"`, dark bg; `isFooterBlurred` is inert (no `<CardFooter>` rendered) — drop it |
| 4 | **Input** (4 sites, §10.3) | Pill `<input>` + focus ring + `disabled` dimming + **`endContent` slot** (save button inside title inputs) |
| 5 | **Link** (`Navigation.tsx:3`) | **Trivial: delete the dead import** — zero usages |
| 6 | **CardFooter** (`CobbleList.tsx:2`) | **Trivial: delete the dead import** — zero usages |
| 7 | **Navbar trio** (`Navigation.tsx:13-33`) | Static-position flex header: `h-12` (replaces `--navbar-height:3rem`), `backdrop-blur` (replaces `isBlurred`), gradient bg, `NavbarContent` justify start/end → flex rows, `NavbarItem` → plain wrappers; no responsive menu to rebuild (`NavbarMenu` not used — verified) |
| 8 | **Dropdown** (`PresetDropdown.tsx:36-56`) | **Hardest**: internal `isOpen` state, portal/absolute menu, focus management + keyboard nav (arrows/Escape), ARIA menu roles, outside-click close, `items`/`onAction` selection API replacement |
| 9 | **Tabs/Tab** (`FileTabs.tsx`) | **Dead file, no importers — just delete it**; nothing to reimplement |
| 10 | **NextUIProvider** (`app/providers.tsx`) | Remove the provider: `Providers` becomes a plain wrapper (or delete it and inline `className="h-full w-full flex"` in `layout.tsx:26`); then drop the `nextui()` plugin + theme content glob from `tailwind.config.js`, and replace the 7 NextUI-token utilities listed in §10.8 with explicit Tailwind values |

Note: **Divider is not used** (verified — no import), so it does not appear in the order.
# 11. Styling

## 11.1 Tailwind config (summary — full verbatim in §13.5)

`tailwind.config.js` (31 lines) — verified identical to §13.5. What matters for styling:

| Key | Value | Effect |
|---|---|---|
| `theme.screens` | `xs: 420px, sm: 540px, md: 768px, lg: 1024px` | **Replaces** the default screen set (no `base`/`xl`/`2xl` exist). `xs`/`sm`/`md` are non-default overrides — `xs` is **420px, not** any Tailwind default; `sm` 540px and `md` 768px differ from defaults 640/768 (md coincidentally matches). |
| `theme.extend.borderRadius.2xl` | `14px` | Overrides default `rounded-2xl` (1rem). Used in 3 live places (§11.7). |
| `theme.extend.backdropBlur.sm` | `3px` | Overrides default `backdrop-blur-sm` (4px). Used once: `CobbleList.tsx:80`. |
| `darkMode` | `"class"` | Dark mode driven by a `dark` class on `<html>`, not media query. |
| `plugins` | `[nextui({ prefix: 'cobbles' })]` | NextUI theme utilities; `cobbles-` prefix set but **never used** (zero matches, §10.8). |
| `content` | `./pages/**`, `./components/**`, `./app/**`, `./node_modules/@nextui-org/theme/dist/**` | Standard globs + NextUI theme dist (required for NextUI-generated utilities to be emitted). |

PostCSS: `postcss.config.js` (6 lines) — `tailwindcss` + `autoprefixer` (full content in §13).

## 11.2 Global CSS — `app/globals.css` (54 lines, full verbatim)

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

/* no light mode for now */
:root {
  --foreground-rgb: 255, 255, 255;
  --background-start-rgb: 0, 0, 0;
  --background-end-rgb: 0, 0, 0;
}

@media (prefers-color-scheme: dark) {
  :root {
    --foreground-rgb: 255, 255, 255;
    --background-start-rgb: 0, 0, 0;
    --background-end-rgb: 0, 0, 0;
  }
}

body {
  color: rgb(var(--foreground-rgb));
  background: black;
}

.hero h1 {
  font-weight: 900;
  transition: transform .12s ease-out;
}


.alert-error {
  /* width: 100%; */
  color: crimson;
  position: fixed;
  top: 63px;
  left: 34px;
}
.alert-success {
  /* width: 100%; */
  color: teal;
  position: fixed;
  top: 63px;
  left: 34px;
}

.container {
  transition-property: opacity, filter;
  transition-timing-function: ease-in-out;
  transition-duration: 250ms;
}
.page-transition {
  opacity: 0;
  filter: blur(12px);
  transition-duration: 250ms;
}
```

Rule-by-rule:

| Rule | Purpose / consumer |
|---|---|
| `@tailwind base/components/utilities` | Standard directives; this file is the **only** CSS entry (imported at `app/layout.tsx:1`, and by dead `app/layoutWorkaround.tsx:1`). |
| `:root` vars (L6-10) | create-next-app leftovers. `--foreground-rgb` **used** at L21; `--background-start-rgb`/`--background-end-rgb` **defined but never used** (dead — `body` hardcodes `background: black` at L22 instead of a gradient from them). |
| `@media (prefers-color-scheme: dark)` (L12-18) | Re-declares the **identical** values — a no-op (both branches are black/white). Only `prefers-color-scheme` in the app. |
| `body` (L20-23) | Text color `rgb(var(--foreground-rgb))` = white; background hardcoded `black`. |
| `.hero h1` (L25-28) | `font-weight: 900` + `transform` transition `.12s ease-out`. Consumer: `components/TitleCursor.tsx:40` — `<div className="hero …">` wrapping per-letter `motion.h1` elements (framer-motion animates `top`/`left`/`opacity`; the transform transition smooths it). |
| `.alert-error` / `.alert-success` (L31-44) | `position: fixed; top: 63px; left: 34px` (just below the 3rem navbar), color `crimson` / `teal`. **Verified used** by `components/AlertMessage.tsx:24`: `className={\`alert-${type === 'error' ? 'error' : 'success'}\`}` on a `motion.div` (framer-motion fade+slide `y: 20→0`, 0.15s). |
| `.container` (L46-50) | `transition-property: opacity, filter; ease-in-out; 250ms`. **DEAD RULE — no element carries `class="container"`.** The transition target is the element with **id** `container` (`app/template.tsx:10`), which has no such class. |
| `.page-transition` (L51-55) | `opacity: 0; filter: blur(12px); transition-duration: 250ms`. Applied by `components/TransitionLink.tsx:23` — `document.querySelector("#container")?.classList.add("page-transition")`, then `await sleep(250)`, then `router.push(href)` (L19-26). **Gotcha:** because the target element never receives `transition-property` (the `.container` class is dead), the opacity/blur change is **instant, not animated** — the 250ms duration is inert. The intended fade-out never smoothly renders. |

## 11.3 Fonts

- **Inter** via `next/font/google` — `app/layout.tsx:4` (`import { Inter } from 'next/font/google'`), `layout.tsx:8` (`const inter = Inter({ subsets: ['latin'] })`), applied to `<body className={inter.className + ' ' + 'h-full'}>` at `layout.tsx:25`.
- Dead duplicate: `app/layoutWorkaround.tsx:2,26` (same Inter import + body class — file is dead, see §18).
- **No other app fonts.** Only font utility in app source: `font-bold` (`components/Navigation.tsx:32`).
- Sandpack bundles its own fonts internally (`node_modules/@codesandbox/sandpack-client/sandpack/static/fonts/{inter,everett,monolisa}*.css`) — loaded by Sandpack's preview iframe, not app styling.

## 11.4 Dark/light mode — ALWAYS dark

- `<html lang="en" className='dark h-full'>` — **hardcoded** at `app/layout.tsx:22` (and dead duplicate `layoutWorkaround.tsx:23`); combined with `darkMode: "class"` in the Tailwind config.
- **No light-mode path anywhere:** zero `dark:` variants in any `.tsx`; zero `light` occurrences in app source; no `setTheme`/`useTheme`/theme toggle (the only `classList`/`documentElement` writes in source are `TransitionLink.tsx:23` adding `page-transition` and `hooks/useDocumentClientSize.ts:13-14` reading `clientWidth/Height`).
- Clerk is also pinned dark: `appearance={{baseTheme: dark}}` from `@clerk/themes` (`app/layout.tsx:3,21`).
- The `prefers-color-scheme: dark` block in globals.css is inert (identical values to the light branch).
- Conclusion: the app renders dark unconditionally; there is no toggle and no light theme to remove.

## 11.5 Design tokens / CSS variables

| Variable | Defined | Used |
|---|---|---|
| `--foreground-rgb` | `app/globals.css:7,14` | `app/globals.css:21` (body color) |
| `--background-start-rgb` | `app/globals.css:8,15` | **never used** (dead) |
| `--background-end-rgb` | `app/globals.css:9,16` | **never used** (dead) |
| `--navbar-height: 3rem` | `components/Navigation.tsx:14` (Tailwind arbitrary-property syntax in a className) | NextUI Navbar internal height var — override documented in §10.8 |

- No other app-level custom properties (grep `--[a-z]` across `app/`+`components/` finds only the above; `constants/presetFiles.ts` contains `rgb(var(` inside **preset bundle code strings** — shipped Sandpack file contents, not app styling).
- Zero `--nextui-*` references in source (§10.8).
- **NextUI theme tokens leaking into app classNames** (`text-default-500`, `from-primary-100/300/400`, `to-primary-400`, `text-tiny`, `shadow-medium`) — documented in §10.8; they die with the plugin and each needs an explicit replacement.

## 11.6 Non-Tailwind styling

### 11.6.1 Inline `style={{…}}` — 16 live usages in TSX

(17th match is a comment: `constants/presetFiles.ts:1707` `// style={{ height: '100vh' }}`.)

| File:line | Element | Style | Purpose |
|---|---|---|---|
| `components/SandEditor.tsx:226` | `SandpackLayout` | `{ borderRadius: '14px', borderWidth: 0 }` | Round the editor to match the `rounded-2xl` (14px) card look |
| `components/SandEditor.tsx:234` | `SandpackFileExplorer` | `{ height: !!height ? sandpackComponentHeight : '100%', flexGrow: 0, width: minWidth }` | Dynamic height from `useDocumentClientSize` (SSR-safe: `height` undefined on server) |
| `components/SandEditor.tsx:250` | `SandpackCodeEditor` (in `ResizablePanel`) | `{ height: …, minHeight: 0 }` | Same dynamic height |
| `components/SandEditor.tsx:263` | `SandpackCodeEditor` (fallback) | `{ height: …, minHeight: 0, flexGrow: 1, flexShrink: 1, width: 'auto', minWidth }` | Mobile layout |
| `components/SandEditor.tsx:281` | `SandpackPreview` | `{ height: … }` | Dynamic height |
| `components/SandEditor.tsx:330` | `SandpackProvider` | `{ display: 'flex', flexDirection: 'column', flexGrow: 1, padding: 16 }` | Page-level flex column |
| `components/SandEditorLoaded.tsx:236` | `SandpackLayout` | `{ borderRadius: '14px', borderWidth: 0, width: '100%' }` | Same as SandEditor:226 + width |
| `components/SandEditorLoaded.tsx:245,261,274,292` | FileExplorer / CodeEditor ×2 / Preview | mirror of `SandEditor.tsx:234,250,263,281` | Same dynamic sizing |
| `components/SandEditorLoaded.tsx:339` | `SandpackProvider` | `{ display: 'flex', flexDirection: 'column', flexGrow: 1, padding: 16 }` | Same as SandEditor:330 |
| `components/ResizablePanel.tsx:55` | `motion.div` (editor column) | `{ width: mWidth, cursor: isDragging ? 'col-resize' : '' }` | `mWidth` is a framer-motion **MotionValue** — width driven by drag, not a static value |
| `components/ResizablePanel.tsx:65` | `motion.div` (drag handle, `w-1` in className) | `{ cursor: 'col-resize', touchAction: 'none' }` | Drag affordance |
| `components/TitleCursor.tsx:52` | per-letter `motion.h1` | `{ opacity, top: 0, left: 0 }` | Animation start state; `animate` then computes px offsets |
| `components/CobbleList.tsx:81` | `motion.div` (card body) | `{ width: 'calc(100% - 12px)' }` | Inset inside the `m-1.5` (6px) margin |
| `components/SandPreview.tsx:33` | `SandpackLayout` | `{ border: 'none' }` | Strip default Sandpack border |

Pattern: Tailwind handles static layout; inline style handles **dynamic** values only (client-measured heights, motion values, `calc()` widths, Sandpack chrome overrides).

### 11.6.2 styled-jsx — only `components/Loader.tsx` (55 lines, full verbatim)

The repo's **only** styled-jsx usage (`<style jsx>` at `Loader.tsx:7`); no other `<style` tags in app source.

```tsx

export default function Loader() {

  return (
    <>
      <span className="loader"></span>
      <style jsx>{`
        .loader {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          display: block;
          margin:15px auto;
          position: relative;
          color: #FFF;
          left: -100px;
          box-sizing: border-box;
          animation: shadowRolling 2s linear infinite;
        }
        
        @keyframes shadowRolling {
          0% {
            box-shadow: 0px 0 rgba(255, 255, 255, 0), 0px 0 rgba(255,   255,      255, 0), 0px 0 rgba(255, 255, 255, 0), 0px 0 rgba (255, 255, 255,      0);
          }
          12% {
            box-shadow: 100px 0 white, 0px 0 rgba(255, 255, 255, 0), 0px  0 rgba     (255, 255, 255, 0), 0px 0 rgba(255, 255, 255, 0);
          }
          25% {
            box-shadow: 110px 0 white, 100px 0 white, 0px 0 rgba(255,   255,      255, 0), 0px 0 rgba(255, 255, 255, 0);
          }
          36% {
            box-shadow: 120px 0 white, 110px 0 white, 100px 0 white, 0px  0 rgba     (255, 255, 255, 0);
          }
          50% {
            box-shadow: 130px 0 white, 120px 0 white, 110px 0 white,  100px 0      white;
          }
          62% {
            box-shadow: 200px 0 rgba(255, 255, 255, 0), 130px 0 white,  120px 0      white, 110px 0 white;
          }
          75% {
            box-shadow: 200px 0 rgba(255, 255, 255, 0), 200px 0 rgba  (255, 255,      255, 0), 130px 0 white, 120px 0 white;
          }
          87% {
            box-shadow: 200px 0 rgba(255, 255, 255, 0), 200px 0 rgba  (255, 255,      255, 0), 200px 0 rgba(255, 255, 255, 0),  130px 0 white;
          }
          100% {
            box-shadow: 200px 0 rgba(255, 255, 255, 0), 200px 0 rgba  (255, 255,      255, 0), 200px 0 rgba(255, 255, 255, 0),  200px 0 rgba(255, 255,     255, 0);
          }
        }


      `}</style>
    </>
  )
}
```

Mechanics: a 10px white dot centered then offset `left: -100px`; `shadowRolling` (2s linear infinite) animates **4 box-shadow offsets** (0px → 100/110/120/130px, then 200px where they go transparent) so up to three trailing white dots appear to the right of the lead dot — a rolling "loading dots" trail.

### 11.6.3 CSS modules / other CSS

- **No CSS modules** in source.
- **Only one source `.css` file: `app/globals.css`.** All other `.css` matches are `.next/` build output and `node_modules/` (Tailwind preflight/utilities, next/font target, Sandpack font css) — not app code.

## 11.7 Styling conventions

**How components style themselves:**

- Plain `className` string literals; **no** `clsx`/`tailwind-merge`/conditional-class helpers. The only dynamic className is a template literal: `AlertMessage.tsx:24` (`alert-${…}`) and `ResizablePanel.tsx:52` (static string built with `{'…'}`).
- **Tailwind + inline `style` mix** is the norm: static layout in className, dynamic values (heights, motion widths, `calc`) in style objects (§11.6.1).
- Arbitrary/opacity-modifier values in active use: `text-white/60` (`CobbleList.tsx:99,134`), `text-white/50` (`CobbleList.tsx:96,131`), `text-slate-300` (`Navigation.tsx:32`), `w-32`/`w-28`/`w-96`/`h-8`/`h-28` (title bars, `TitleCursor.tsx:40`), `--navbar-height:3rem` arbitrary property (`Navigation.tsx:14`), `drop-shadow-sm` (`CobbleList.tsx:96,131`).
- Color palette: black/white base + NextUI **primary-token gradients** (`bg-gradient-to-r from-primary-100 …` — §10.8): `Navigation.tsx:14` (`from-primary-100`), `CobbleList.tsx:80` (`from-primary-100 to-black`), `TitleCursor.tsx:50` (`from-primary-300 to-primary-400` + `bg-clip-text text-transparent` gradient text), `layoutWorkaround.tsx:28` (`from-pink-500 via-red-500 to-yellow-500` — dead file).
- Custom `rounded-2xl` (14px) in: `SandEditor.tsx:292`, `SandEditorLoaded.tsx:303` (framer-motion black cover overlay), `CobbleList.tsx:80`; commented-out `SandPreview.tsx:44`.
- Custom `backdrop-blur-sm` (3px): `CobbleList.tsx:80` only.
- CSS-defined colors `crimson`/`teal`: only in `.alert-error`/`.alert-success` (globals.css).

**Custom screen usage (remember `xs` = 420px, not a default):**

| Breakpoint | Usages |
|---|---|
| `xs:` (420px) | `Navigation.tsx:32` (`hidden xs:block` — brand label appears ≥420px); `SandEditor.tsx:171,192,209,217` (`xs:w-auto`, `xs:ml-3`, `xs:mt-0`); `SandEditorLoaded.tsx:186,207,224` (same set). Pattern: title-bar rows stack on phones, inline from 420px. |
| `sm:` (540px) | `Navigation.tsx:14` (`sm:px-2`), `Navigation.tsx:19` (`sm:flex`), `SandEditor.tsx:170,217`, `SandEditorLoaded.tsx:185`, `CobbleList.tsx:59` (`sm:grid-cols-2`). |
| `md:` (768px) | `SandEditor.tsx:149,170,171`, `SandEditorLoaded.tsx:165,185,186` (title-bar reflow: `md:w-56`, `md:grow-0`, `md:pr-6`, `md:max-w-xs`); `CobbleList.tsx:59` (`md:grid-cols-3`). |
| `lg:` (1024px) | `CobbleList.tsx:59` only — `lg:grid-cols-4`. |

- The responsive collection grid (`CobbleList.tsx:59`): `grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4` — the app's only multi-breakpoint grid.
- `SandEditor.tsx:232` / `SandEditorLoaded.tsx:243` gate the file-explorer layout with a **JS width check** (`width > 768`) rather than a CSS breakpoint — duplicating the `md` threshold in code (client-measured via `useDocumentClientSize`).
- Page-level shells are minimal: `app/template.tsx:8-12` (`w-full flex flex-col` + `#container`), `app/layout.tsx:25` (`h-full`); most route pages (`app/page.tsx`, `app/cairn/page.tsx`, `app/editor/*`, `app/not-found.tsx`) carry **no** classNames — layout is delegated to components.

**Verified dead/inert styling items (for §18):**
1. `.container` rule (globals.css:46-50) — never applied; target element uses `id="container"` (`app/template.tsx:10`), so the `.page-transition` fade is instant, not 250ms-animated.
2. `--background-start-rgb` / `--background-end-rgb` — defined, never consumed.
3. `prefers-color-scheme: dark` block — identical values, no effect.
4. `nextui({prefix: 'cobbles'})` — prefix never used in source (§10.8).

**Verified LIVE:** `Loader.tsx` — imported and rendered in both editors' save buttons: `SandEditor.tsx:14,166` and `SandEditorLoaded.tsx:14,181` (`{!!saved ? <span><Loader />{` `}</span> : 'save cobble'}` — the dot-trail animation shows during the 3s "saved" state).
# 12a. Module breakdown — `components/` (14 files, 1404 lines)

All paths relative to project root. Line counts verified with `wc -l` (match 00-inventory).
Every consumer and dead-code claim below is grep-verified.

## 12a.1 Component graph (one paragraph)

Entry points from `app/` pages: the live root template `app/template.tsx:9` renders **Navigation** on every page; `app/page.tsx:9` renders **TitleCursor** (home hero); `app/editor/page.tsx:6` renders **SandEditor**; `app/editor/[id]/page.tsx:20` renders **SandEditorLoaded**; `app/cairn/page.tsx:22` renders **CobbleList**. Navigation renders three **TransitionLink** instances (Navigation.tsx:21,24,27). SandEditor renders **PresetDropdown** (:216), **AlertMessage** (:145-146), **Loader** (:166) and **ResizablePanel** (:243, wrapping `SandpackCodeEditor`). SandEditorLoaded renders the same set minus PresetDropdown (preset locked) — AlertMessage :161-162, Loader :181, ResizablePanel :254. CobbleList renders one **SandPreview** per card (:147) inside a NextUI `Card`. SandPreview is a self-contained `SandpackProvider`+`SandpackPreview`. The remaining three files form a dead island: **PageTransition** (imported by `app/template.tsx:2` but never rendered), which renders **FrozenRouter**; FrozenRouter is also imported by dead `app/ClientLayout.tsx:2`, which is only imported by dead `app/layoutWorkaround.tsx:4`. **FileTabs** has no importers at all.

## 12a.2 File table

| File | Lines | Exports (public API) | Consumer(s) (file:line) | Refs |
|---|---|---|---|---|
| `AlertMessage.tsx` | 30 | default `AlertMessage({ message, type? })` | SandEditor.tsx:11,145-146; SandEditorLoaded.tsx:11,161-162 | 11 §11.2 (`.alert-error`/`.alert-success`) |
| `CobbleList.tsx` | 160 | default `CobbleList({ cobbles? })` | app/cairn/page.tsx:1,22 | 09 §9.3-9.4; 10 §10.4 |
| `FileTabs.tsx` | 38 | default `FileTabs({ files })` | **none — dead** | 10 §10.4 (Tabs/Tab) |
| `FrozenRouter.tsx` | 13 | default `FrozenRouter({ children })` | PageTransition.tsx:2,23 (dead); app/ClientLayout.tsx:2,23 (dead) → **dead** | — |
| `Loader.tsx` | 55 | default `Loader()` (no props) | SandEditor.tsx:14,166; SandEditorLoaded.tsx:14,181 | 11 §11.6.2 (only styled-jsx) |
| `Navigation.tsx` | 36 | default `Navigation()` (no props) | app/template.tsx:1,9 (live); app/layoutWorkaround.tsx:5,30 (dead) | 10 §10.4/§10.8; 04 §4.1 |
| `PageTransition.tsx` | 44 | default `PageTransition({ children })` | app/template.tsx:2 — import only, never rendered → **dead** | 11 §11.2 (`.page-transition`) |
| `PresetDropdown.tsx` | 61 | default `PresetDropdown`; `type Presets`; `type Preset` | SandEditor.tsx:6,216-220; SandEditorLoaded.tsx:6 (type `Preset` only) | 10 §10.4; 6a (preset keys) |
| `ResizablePanel.tsx` | 84 | default `ResizablePanel` | SandEditor.tsx:12,243-248; SandEditorLoaded.tsx:12,254-259 | 11 §11.6.1 |
| `SandEditor.tsx` | 356 | default `SandEditor()` (no props) | app/editor/page.tsx:1,6 | 06b (all) |
| `SandEditorLoaded.tsx` | 367 | default `SandEditorLoaded({ cobble })`; `type Cobble`; `type CobbleServer` | app/editor/[id]/page.tsx:1,20; types also in CobbleList.tsx:5, SandPreview.tsx:4, app/cairn/page.tsx:2 | 06b (all) |
| `SandPreview.tsx` | 49 | default `SandPreview({ cobble, disabled })` | CobbleList.tsx:4,147-150 | 6a |
| `TitleCursor.tsx` | 75 | default `TitleCursor` | app/page.tsx:2,9-14 | 11 §11.2 (`.hero h1`); 10 §10.8 |
| `TransitionLink.tsx` | 36 | default `TransitionLink` | Navigation.tsx:4,21,24,27 | 11 §11.2 (`.page-transition` 250ms); 04 §4.1 |

## 12a.3 Per-file notes

### 1. AlertMessage.tsx (30)
Purpose: animated success/error toast for the editor chrome.
Imports: `framer-motion` (`motion`) only.
Props: `message: string`, `type?: 'success' | 'error'` (absent → success). No state.
`motion.div` with shared `transition` (0.15s) and `init`/`anim` variants (opacity 0→1, y 20→0); `exit="init"` for AnimatePresence. `className={`alert-${type === 'error' ? 'error' : 'success'}`}` maps to the two globals.css rules (refs 11 §11.2).

### 2. CobbleList.tsx (160)
Purpose: collection grid of cobble cards for `/cairn`.
Imports: `@nextui-org/react` (Button, Card, CardFooter, Chip), `react`, `./SandPreview`, `./SandEditorLoaded` (type `CobbleServer`), `framer-motion` (motion), `next/link`, `@clerk/nextjs` (useUser), `@lib/deleteCobble`.
Props: `cobbles?: CobbleServer[]` (rendered only when `!!cobbles`, :54). No local state beyond `useUser()`.
Signed-in variant: plain `div` title row + delete `Button` + `Link`-wrapped open `Button`; guest variant: whole title row is the `Link` (refs 09 §9.3). Grid `grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4` (:59). Delete → `deleteCobble(id)` server action with no confirm/loading/try-catch (refs 09 §9.4, 07 §7.4). NextUI `Card`/`Chip` props: refs 10 §10.4. Full anatomy: refs 09 §9.3.

### 3. FileTabs.tsx (38) — DEAD
Purpose: NextUI `Tabs`/`Tab` file-switcher wrapper (never wired up).
Imports: `react`, `@nextui-org/react` (Tabs, Tab).
Props: `files: { title: string; content: React.JSX.Element }[]` → one `Tab` per entry, `size="sm" variant="underlined"`. Grep-verified: zero importers anywhere in the repo.

### 4. FrozenRouter.tsx (13) — DEAD
Purpose: freeze `LayoutRouterContext` across layout transitions via `useRef`.
Imports: `next/dist/shared/lib/app-router-context.shared-runtime` (LayoutRouterContext), `react` (useContext, useRef).
Props: `{ children: React.ReactNode }`. Captures the router context into a ref and re-provides it frozen to children. Dead: its only importers are dead files (PageTransition.tsx:2; app/ClientLayout.tsx:2, itself only imported by dead layoutWorkaround.tsx:4).

### 5. Loader.tsx (55)
Purpose: spinner shown inside the editor save button while saving.
Imports: none (markup + styled-jsx only).
Props: none. 10px dot with `box-shadow` keyframes `shadowRolling` (2s linear infinite) — **the only styled-jsx in the project** (refs 11 §11.6.2). Rendered inside the save button while `saved === true` (refs 06b §1.5). Live in both editors — do NOT flag dead.

### 6. Navigation.tsx (36)
Purpose: site navbar (home / editor / collection + user button).
Imports: `@clerk/nextjs` (UserButton, useUser), `@nextui-org/react` (Link, Navbar, NavbarContent, NavbarItem), `./TransitionLink`.
Props: none. NextUI `Navbar` (`position="static"`, `isBlurred`, `maxWidth="full"`, no `NavbarMenu`). Left: three `TransitionLink` items (:21,24,27). Right: `UserButton` (only when `isLoaded && user`, `afterSignOutUrl='/'`) + `COBBLES` text. `className="--navbar-height:3rem bg-gradient-to-r from-primary-100 sm:px-2"` — internal NextUI var override + gradient class that dies with the plugin (refs 10 §10.8, 11 §11.5). Rendered by the live template (refs 04 §4.1). Dead import: `Link` (:3, refs 10 §10.1).

### 7. PageTransition.tsx (44) — DEAD
Purpose: AnimatePresence-based page transition wrapper (superseded by TransitionLink + CSS).
Imports: `@components/FrozenRouter`, `react` (ElementRef, forwardRef, useEffect, useState), `framer-motion` (AnimatePresence, motion), `next/navigation` (usePathname, useSelectedLayoutSegment, useSelectedLayoutSegments).
Props: `{ children: React.ReactNode }`. `AnimatePresence mode="popLayout"` around a `forwardRef` `motion.div` (`Child`) keyed by `useSelectedLayoutSegment()`, wrapping children in `FrozenRouter`. Dead: sole importer `app/template.tsx:2` never renders it (template.tsx:6-14 renders only `Navigation` + the `#container` div).

### 8. PresetDropdown.tsx (61)
Purpose: preset picker dropdown for the new-cobble editor.
Imports: `react`, `@nextui-org/react` (Dropdown, DropdownTrigger, DropdownMenu, DropdownItem, Button), `@constants/presets`.
Props: `className?`, `onSelect?: (newValue: unknown) => void` (SandEditor casts the key to `Preset`, SandEditor.tsx:324), `selected?: Preset`. Flat `Button` trigger shows the selected preset (or "Select preset"); menu items = `Object.keys(presets)` (11 active presets, refs 6a). Exports types `Presets = typeof presets` and `Preset = keyof Presets` — the `Preset` type is used project-wide (both editors, SandPreview types). Dropdown structure: refs 10 §10.4.

### 9. ResizablePanel.tsx (84)
Purpose: drag-resizable wrapper around the Sandpack code editor.
Imports: `@hooks/useDocumentClientSize`, `framer-motion` (PanInfo, motion, useDragControls, useMotionValue), `react` (useEffect, useState).
Props: `children?`, `initWidth=400`, `minWidth=180`, `maxWidth=800`, `setResizeValue=()=>{}`. State: `isDragging`. Width held in a `useMotionValue`, clamped in a `useEffect` (:42-48); drag handle is the 4px right column (`drag="x"`, zero elastic/momentum); double-click resets to `initWidth` (:59-61). The editor stores the reported width as the cobble's `resizeValue` doc field (refs 06b §1.3). Inline styles: refs 11 §11.6.1.

### 10. SandEditor.tsx (356) — refs 06b
Purpose: new-cobble editor (root `/editor`).
Imports: `react` (Suspense, useCallback, useEffect, useState), `@codesandbox/sandpack-react` (9 symbols), `@codesandbox/sandpack-themes` (nightOwl), `@constants/presets`, `@components/PresetDropdown`, `@nextui-org/react` (Button, Input), `framer-motion` (AnimatePresence, Variants, motion), `@hooks/useWindowSize`, `@clerk/nextjs` (useUser), `./AlertMessage`, `./ResizablePanel`, `@hooks/useDocumentClientSize`, `./Loader`.
State (inner `SandLayout`): `title`, `newFileName`, `showNewFileInput`, `error`, `message`, `saved`, `initWidth`, `resizeValue`.
Two-component split: outer default export owns `SandpackProvider` (`files`/`template`/`externalResources` from `presets[preset]`, `theme={nightOwl}`, preset state defaults `'react'`); inner `SandLayout` renders the chrome (title `Input` + save `Button`, add/delete-file controls, `SandpackLayout` with `SandpackFileExplorer` + `ResizablePanel(SandpackCodeEditor)` + `SandpackPreview` on `width > 768`, loading veil while status is initial). Save: guard (title + signed-in) → `POST /api/addCobble` → response parsed but discarded (no `response.ok` check) → "saved! :)" for 3s, no navigation. Renders `PresetDropdown`; preset switch REPLACES the whole file tree with the starter bundle — unsaved work lost, no confirm (refs 06b §1.5, §4). Full walkthrough (shared layout, state, save flow, verbatim excerpts): **refs 06b §1, §2, §4**.

### 11. SandEditorLoaded.tsx (367) — refs 06b
Purpose: saved-cobble editor (`/editor/[id]`).
Imports: same shape as SandEditor, plus `Sandpack` from `@codesandbox/sandpack-react` (unused); no `Suspense`.
State (inner `SandLayout`): `title` (seeded from `cobble.title`), `newFileName`, `showNewFileInput`, `error`, `message`, `saved`, `resizeValue` (seeded from `cobble.resizeValue`), `initWidth`.
Exposes `Cobble` / `CobbleServer` types at :26-35 (`files` typed bare `{}`) — imported by SandPreview, CobbleList, app/cairn/page.tsx, app/editor/[id]/page.tsx (code smell: canonical doc types live in a client component, refs 07 §7.4). Takes `cobble: CobbleServer`, POSTs to `/api/editCobble?id=`; `response` is reassigned to parsed JSON at :106 then discarded. Does NOT render `PresetDropdown` — preset locked (refs 06b §2). Full walkthrough: **refs 06b §1, §2**.

### 12. SandPreview.tsx (49)
Purpose: per-card Sandpack preview inside CobbleList.
Imports: `@codesandbox/sandpack-react` (SandpackFiles, SandpackLayout, SandpackPreview, SandpackProvider), `react`, `./SandEditorLoaded` (type `CobbleServer`), `@constants/presets`.
Props: `cobble: CobbleServer`, `disabled: boolean`. No state.
Self-contained `SandpackProvider` + `SandpackLayout` + `SandpackPreview` (`showRefreshButton=false`). `theme="dark"` (string, not nightOwl); `files` from the saved doc cast to `SandpackFiles`; `template`/`dependencies`/`externalResources` from `presets[cobble.preset]` — UNGUARDED lookup (throws for commented-out preset keys). `disabled` prop is declared (:10) and passed `true` by CobbleList.tsx:149 but never read. Details: refs 6a.

### 13. TitleCursor.tsx (75)
Purpose: animated home hero title.
Imports: `@hooks/useMouse`, `framer-motion` (motion), `react` (useLayoutEffect, useState).
Props: `animation?` ('none'|'bump'|'flow', default 'none'), `delayAnimation?=0`, `fixCap?=1`, `length?=5`, `title?='Hello World'`. State: `flow`.
Renders `length` stacked `motion.h1` layers — each layer repeats the ENTIRE title string (`new Array(length).fill(title)`, :26), not per-character — with opacity falloff, mouse parallax (`useMouse`, elementX/Y × −0.1) and a `flow` boolean toggled by a self-rescheduling `setInterval` (:30-36). Used at app/page.tsx:9 with `{ delayAnimation: 2000, fixCap: 3, length: 8, title: "Bienvenue" }` (animation left at default). `.hero h1` CSS: refs 11 §11.2; `from-primary-300 to-primary-400` gradient: refs 10 §10.8. **`animation` prop is declared but never read** — 'bump'/'flow'/'none' have no effect (see §12a.4).

### 14. TransitionLink.tsx (36)
Purpose: link wrapper that runs the CSS page-transition fade before navigating.
Imports: `next/link` (Link, LinkProps), `next/navigation` (useRouter).
Props: `{ children, href } & LinkProps`. No state.
`preventDefault` → add `.page-transition` class to `#container` (app/template.tsx:10) → `sleep(250)` (matches the 250ms `.page-transition` fade in globals.css, refs 11 §11.2) → `router.push(href)`. This is the LIVE transition mechanism (refs 04 §4.1); note the fade is instant in practice because the CSS rule targets `.container` (class), which no element uses — refs 11 §11.2.

## 12a.4 Dead / unused members inside live files (grep-verified)

| Location | Item | Status |
|---|---|---|
| SandEditor.tsx:2 | `Suspense` import | unused |
| SandEditor.tsx:3 | `SandpackConsole` import | used only in comment :279 |
| SandEditor.tsx:3 | `SandpackFile` import | unused in JSX |
| SandEditor.tsx:55 | `runSandpack`, `updateFile`, `updateCurrentFile`, `visibleFiles` destructured | all unused |
| SandEditor.tsx:90 | `savedCobble` variable | assigned, never read (refs 06b §1.5) |
| SandEditorLoaded.tsx:3 | `Sandpack` import | unused in JSX |
| SandEditorLoaded.tsx:3 | `SandpackConsole` import | used only in comment :290 |
| SandEditorLoaded.tsx:6 | `PresetDropdown` default import | unused (preset locked; only the `Preset` type is used) |
| SandEditorLoaded.tsx:70 | `visibleFiles` destructured | unused |
| CobbleList.tsx:3 | `React` import | unused (new JSX transform) |
| CobbleList.tsx:2 | `CardFooter` import | unused (refs 10 §10.1) |
| CobbleList.tsx:16-28 | `cardVariants` | defined, never applied (usage commented out :67-69; refs 09 §9.3) |
| Navigation.tsx:3 | `Link` import | unused (refs 10 §10.1) |
| PresetDropdown.tsx:1 | `React` import | unused (new JSX transform) |
| SandPreview.tsx:3 | `React` import | unused (new JSX transform) |
| ResizablePanel.tsx:3 | `useDragControls` import | unused (drag uses the `drag="x"` prop, not controls) |
| TitleCursor.tsx:9 | `animation` prop | declared + defaulted, never read — no behavior difference across 'none'/'bump'/'flow' |
| SandPreview.tsx:10 | `disabled` prop | declared, never read (CobbleList.tsx:149 passes `disabled={true}`; refs 6a) |

In dead file PageTransition.tsx (for completeness): `useEffect`, `useState` (:3) and `useSelectedLayoutSegments` (:8) are also unused imports.

Also note (behavioral, not dead code): CobbleList.tsx:66 `key={id + cobble.title}` is number+string concatenation of the array INDEX — unstable key (refs 09 §9.3).

## 12a.5 Dead-file status (step-2 flags — verified)

- **FileTabs.tsx** — CONFIRMED dead. Zero importers repo-wide.
- **FrozenRouter.tsx** — CONFIRMED dead. Importers are only PageTransition.tsx:2 (dead) and app/ClientLayout.tsx:2 (dead; ClientLayout is only imported by dead layoutWorkaround.tsx:4).
- **PageTransition.tsx** — CONFIRMED dead. Sole importer app/template.tsx:2 imports it but the template body (:6-14) renders only `Navigation` + the `#container` div; `PageTransition` appears in no JSX.

Together with dead `app/ClientLayout.tsx` and `app/layoutWorkaround.tsx` these form a dead island: layoutWorkaround → ClientLayout → FrozenRouter ← PageTransition (← template import only).

## 12a.6 Cross-reference notes for §18

- Unused-import count in the two editor files alone: 5 named sandpack symbols + `Suspense` (SandEditor), 2 sandpack symbols + `PresetDropdown` default (SandEditorLoaded) — all importable from `@codesandbox/sandpack-react` / `@nextui-org/react`, so cleanup is safe and behavior-neutral.
- `Cobble`/`CobbleServer` exported from a client component (SandEditorLoaded.tsx:26-35) and imported by RSC pages (app/cairn/page.tsx:2, app/editor/[id]/page.tsx:1) — works only because they are type-only; moving them to `lib/` is the clean fix (refs 07 §7.4).
- `TitleCursor`'s `animation` prop is a no-op API surface; the interval-based `flow` toggle is the only animation that exists.
- Three files carry bare unused `React` imports (CobbleList, PresetDropdown, SandPreview) — harmless under the automatic JSX runtime, but a lint cleanup candidate.

## 12a.7 Verification notes

- All 14 files read in full; line counts from `wc -l` (AlertMessage 30, CobbleList 160, FileTabs 38, FrozenRouter 13, Loader 55, Navigation 36, PageTransition 44, PresetDropdown 61, ResizablePanel 84, SandEditor 356, SandEditorLoaded 367, SandPreview 49, TitleCursor 75, TransitionLink 36 = 1404).
- Consumer map from a single repo-wide grep over `*.tsx` for all 14 component names, spot-checked by reading app/template.tsx, app/layout.tsx, app/page.tsx, app/cairn/page.tsx, app/editor/page.tsx, app/editor/[id]/page.tsx import/render lines.
- Dead-file chain confirmed: layoutWorkaround.tsx:4 → ClientLayout.tsx:2 → FrozenRouter; PageTransition.tsx:2 → FrozenRouter; template.tsx:2 imports PageTransition without rendering it.
- No secrets appear in any of the 14 files (no env var references at all).
# 12b. Module breakdown — lib/ + hooks/

8 files, 266 lines total (lib/ 92, hooks/ 174). Depth for schema/ownership/CRUD plan → §7 (07-data.md). Editor-side hook usage → §6b §1.3 (06b-editor-components.md:55) and §11.7 (11-styling.md:235).

## Summary table

| File | Lines | Exports (exact) | Consumer(s) | Refs |
|---|---|---|---|---|
| lib/mongodb.ts | 33 | `export default clientPromise` — `Promise<MongoClient>` | lib/getCobble.ts:1, lib/getCobbles.ts:2, lib/deleteCobble.ts:2; pages/api/{addCobble,editCobble,getCobble,getCobbles,deleteCobble}.js:1 | §7.1, §7.5 |
| lib/getCobble.ts | 19 | `export default async function getCobble(id: string)` — raw doc, untyped | app/editor/[id]/page.tsx:2 (RSC, call :12) | §7.3, §7.4 |
| lib/getCobbles.ts | 17 | `export default async function getCobbles()` — raw doc array | app/cairn/page.tsx:3 (RSC, call :9) | §7.3, §7.5 |
| lib/deleteCobble.ts | 23 | `export default async function deleteCobble(id: string)` — server action | components/CobbleList.tsx:9 (client, call :34) | §7.3, §7.4 |
| hooks/useDocumentClientSize.ts | 38 | `export default function useDocumentClientSize()` — `{ width, height }` | SandEditor.tsx:13 (:57), SandEditorLoaded.tsx:13 (:72), ResizablePanel.tsx:2 (:23) | §6b 1.3, §11.7 |
| hooks/useKeyPress.ts | 33 | `export default useKeyPress` — `(targetKey: string) => boolean` | **none — dead** | — |
| hooks/useMouse.ts | 66 | `export default function useMouse()` — `{ state: MouseState, ref }`; type `MouseState` (L3) | TitleCursor.tsx:2 (:24) | — |
| hooks/useWindowSize.ts | 37 | `export default function useWindowSize()` — `{ width?, height? }` | SandEditor.tsx:9 (:58), SandEditorLoaded.tsx:9 (:73) | §6b 1.3 |

## lib/

### lib/mongodb.ts (33 lines)
- **Purpose**: shared `MongoClient` singleton for the whole app.
- **Exports**: `export default clientPromise` — `Promise<MongoClient>` (L33).
- **Imports/deps**: `mongodb` (`MongoClient`); `process.env.MONGODB_URI`.
- **Consumers** (grep-verified): lib/getCobble.ts:1, lib/getCobbles.ts:2, lib/deleteCobble.ts:2; pages/api/addCobble.js:1, editCobble.js:1, getCobble.js:1, getCobbles.js:1, deleteCobble.js:1.
- **Quirks**: throws at module load if `MONGODB_URI` missing (L3–5); dev caches connect promise on `globalThis._mongoClientPromise` for HMR, prod connects directly (L13–29). All 5 API handlers import it, but only addCobble.js/editCobble.js are live routes (§05) — both persistence paths share one client (§7.5).

### lib/getCobble.ts (19 lines)
- **Purpose**: fetch one cobble by ObjectId.
- **Exports**: `export default async function getCobble(id: string)` (L6) — returns the raw doc (no type annotation; caller casts).
- **Imports/deps**: `./mongodb` (default), `mongodb` (`ObjectId`).
- **Consumers** (grep-verified): app/editor/[id]/page.tsx:2, call at :12 — an RSC page (not a server action). The page `JSON.parse(JSON.stringify())`s the result to `CobbleServer` with no not-found handling (null cobble flows on and throws in SandEditorLoaded, §6b).
- **Quirks**: L17 `throw new Error(e as string)` casts the caught error *object* to a string → error message becomes `[object Object]`. No ownership/reader filtering (no `userId` match) — §7.4.

### lib/getCobbles.ts (17 lines)
- **Purpose**: list cobbles for the cairn collection page.
- **Exports**: `export default async function getCobbles()` (L6) — raw doc array.
- **Imports/deps**: `./mongodb` (default) only.
- **Consumers** (grep-verified): app/cairn/page.tsx:3, call at :9 — an RSC page.
- **Quirks**: L1 `"use sever"` — **confirmed exact line, inert**: a bare string expression, not a recognized directive (the directive would be `"use server"`); module loads as a plain ES module. `find({}).limit(20)` with **no sort** → cairn shows the 20 oldest cobbles, the rest unreachable (§7.3).

### lib/deleteCobble.ts (23 lines)
- **Purpose**: delete one cobble, then refresh the cairn page.
- **Exports**: `export default async function deleteCobble(id: string)` (L6) — the only `"use server"` directive in lib/ (L1), i.e. a **server action** (not called from an RSC page).
- **Imports/deps**: `./mongodb` (default), `mongodb` (`ObjectId`), `next/cache` (`revalidatePath`).
- **Consumers** (grep-verified): components/CobbleList.tsx:9, call at :34 — a client component invoking the action.
- **Quirks**: `deleteOne({_id})` then `revalidatePath('/cairn')` (L16); returns the `DeleteResult`, which the caller discards. No ownership check (§7.4); caller has no confirm dialog, no loading state, no try/catch (§7.3).

## hooks/

### hooks/useDocumentClientSize.ts (38 lines)
- **Purpose**: responsive viewport width/height for client components.
- **Exports**: `export default function useDocumentClientSize()` (L9) — `{ width: number, height: number }` (type `WindowSize`, L4–7).
- **Imports/deps**: `react` (`useEffect`, `useState`); `"use client"` directive (L1) — the only hook with one.
- **Consumers** (grep-verified): SandEditor.tsx:13 (call :57), SandEditorLoaded.tsx:13 (call :72), ResizablePanel.tsx:2 (call :23).
- **Quirks**: initial state reads `document.documentElement.clientWidth/clientHeight` behind a `typeof window` guard (L13–14); the resize handler then measures `window.innerWidth/innerHeight` (L22–25) — measurement-source mismatch. Powers the JS `width > 768` file-explorer gate in **both editors** (SandEditor.tsx:232, SandEditorLoaded.tsx:243 — duplicates Tailwind's `md` breakpoint in code, §11.7) and feeds `maxWidth`/`initWidth` for the resizable panel (SE:60–61, SEL:75–76, §6b 1.3).

### hooks/useKeyPress.ts (33 lines)
- **Purpose**: boolean state for a target key being pressed.
- **Exports**: `export default useKeyPress` (L33) — `(targetKey: string) => boolean` (L3).
- **Imports/deps**: `react` (default `React` — unused — plus `useEffect`, `useState`). No `"use client"` directive.
- **Consumers** (grep-verified): **none** — zero importers project-wide (grep over all .ts/.tsx/.js/.jsx). Confirms the step-2 dead-code flag.
- **Quirks**: dead file; document-level keydown/keyup listeners (L20–21) never attached in practice.

### hooks/useMouse.ts (66 lines)
- **Purpose**: track mouse position relative to an element ref.
- **Exports**: `export default function useMouse()` (L21) — `{ state: MouseState, ref: RefObject<HTMLDivElement> }`; named type export `MouseState` (L3–10).
- **Imports/deps**: `react` (default). No `"use client"` directive.
- **Consumers** (grep-verified): TitleCursor.tsx:2 (call :24) — the parallax title effect; sole consumer.
- **Quirks**: document-level `mousemove` listener (L58) `setState`s on **every** mouse move while mounted — a global re-render source for the component's lifetime.

### hooks/useWindowSize.ts (37 lines)
- **Purpose**: SSR-safe window height for the editors.
- **Exports**: `export default function useWindowSize()` (L8) — `{ width?: number, height?: number }` (type `WindowSize`, L3–6).
- **Imports/deps**: `react` (`useEffect`, `useState`). No `"use client"` directive.
- **Consumers** (grep-verified): SandEditor.tsx:9 (call :58), SandEditorLoaded.tsx:9 (call :73) — both destructure only `{ height }`.
- **Quirks**: initializes `undefined` so server/client renders match (SSR-safe gate `!!height && ...` at SE:232 / SEL:243). Works only because all consumers are client components.

## Dead / unused members

- `hooks/useKeyPress.ts` — entire file: zero importers; L3 `useKeyPress` never referenced outside itself.
- `ResizablePanel.tsx:23` — `const { width } = useDocumentClientSize();` — `width` never read (new; 12a had only flagged the unused `useDragControls` at ResizablePanel:3). Live consumer paying for a resize listener for nothing.
- `useKeyPress.ts:1` — unused default `React` import (subsumed by the dead file).

## New findings for §18

1. ResizablePanel.tsx:23 unused `width` from `useDocumentClientSize` (see above).
2. useDocumentClientSize measures `documentElement` on init (L13–14) but `window` on resize (L22–25) — values can diverge (e.g. scrollbars).
3. 3 of 4 hooks (useMouse, useWindowSize, useKeyPress) lack `"use client"`; they load only because every importer is a client component — fragile if ever imported from a server component.
4. lib/ return types are all untyped raw Mongo docs; the `CobbleServer` cast happens in the RSC pages (JSON round-trip) and the type itself lives in a client component (SandEditorLoaded.tsx:26–35, §6b/§7.2).
# 12c. Module breakdown — constants/ + pages/api/

8 files, 2,232 lines total (constants/ 2,127; pages/api/ 105). Depth elsewhere: preset counts + verbatim tables → §6a (06a-editor-presets-preview.md:7, :78); full handler bodies, quirks, 7-point `app/api` migration plan → §5 (05-api-routes.md:23, :73, :134); tsconfig include quirk → §13.2 (13-config-env.md:24–25). Status legend: **LIVE** = fetched by client code; **DEAD** = zero importers/fetchers (grep-verified); **BROKEN** = reads the wrong database.

## Summary table

| File | Lines | Exports (exact) | Consumer(s) | Refs |
|---|---|---|---|---|
| constants/presets.ts | 107 | `export default presets` (L107) | SandPreview.tsx:5, SandEditor.tsx:5, SandEditorLoaded.tsx:5, PresetDropdown.tsx:3 | §6a.1 |
| constants/presetFiles.ts | 1888 | `export default presetFiles` (L1888) | presets.ts:2 (only) | §6a.2 |
| constants/languageOptions.ts | 132 | `export default languageOptions` (L132) | — none (DEAD) | — |
| pages/api/addCobble.js | 21 | `export default async function addCobble(req, res)` (L3) | SandEditor.tsx:76 | §5, §13.2 |
| pages/api/editCobble.js | 32 | `export default async function editCobble(req, res)` (L4) | SandEditorLoaded.tsx:92 | §5 |
| pages/api/getCobble.js | 19 | `export default async function getCobble(req, res)` (L4) | — none (DEAD + BROKEN) | §5 |
| pages/api/getCobbles.js | 14 | `export default async function getCobbles(req, res)` (L3) | — none (DEAD) | §5 |
| pages/api/deleteCobble.js | 19 | `export default async function deleteCobble(req, res)` (L4) | — none (DEAD) | §5 |

## constants/

### 1. constants/presets.ts (107 lines — read fully)

- **Purpose**: single source of truth for Sandpack preset definitions — per preset key: `template`, `dependencies`, `externalResources`, `files` (starter bundle pulled from presetFiles.ts).
- **Imports**: `SandpackPredefinedTemplate` from `@codesandbox/sandpack-react/types` (L1); `files` from `./presetFiles` (L2).
- **Exports**: default `presets` only (L107). Inline type `Presets` (L4–11) is NOT exported.
- **Entries — 11 active + 3 commented out (verified)**:
  - Active (L16–103): `react`, `react-ts`, `styled-components`, `styled-components-ts`, `framer-motion`, `framer-motion-ts`, `@react-three`, `@react-three-ts`, `p5.js`, `typescript`, `html-css-js`.
  - Commented out: `next` (L28–34, with `files: null`), `next-ts` (L35–40), `html-css` (L91–96). Full table → §6a.1.
  - Template mapping: react family → `"react"`/`"react-ts"` (styled-components, framer-motion, @react-three reuse them); `p5.js` → `"static"`; `typescript` → `"vanilla-ts"`; `html-css-js` → `"vanilla"`.
- **Quirks**:
  - All 11 `dependencies` are empty `{}` (L18, 24, 43, 49, 55, 61, 68, 74, 81, 87, 99) — real packages live inside each bundle's `/package.json` code string in presetFiles.ts (§6a.2).
  - `externalResources`: Tailwind CDN (`https://cdn.tailwindcss.com`) for the 8 react-family presets; jQuery 3.7.1 CDN for `html-css-js` (L100); `[]` for `p5.js` and `typescript`.
  - Loose typing: `dependencies: {}` (L7) and `files: {} | null` (L9) — no structural type.
  - SandPreview's UNGUARDED `presets[cobble.preset]` lookup throws for a cobble saved under a commented-out key (e.g. `next`) (§6a.4).

### 2. constants/presetFiles.ts (1888 lines — SKIMMED head/tail; generated bundle content)

- **Purpose**: per-preset starter file bundles; each bundle is a `path → { code: ... }` record (the SandpackFiles shape).
- **Imports**: none. **Exports**: default `presetFiles` only (L1888).
- **Export map (L1872–1886) — 13 keys**: the 11 active preset keys plus `next` and `next-ts`. There is NO `html-css` bundle; the only html-css-ish content is the fully commented-out `filesHtmlCssJs00` variant (L1849–1869).
- **Structure (no content dump)**: 13 top-level `const filesX = {...}` bundles, then the commented-out `filesHtmlCssJs00` block, then the `presetFiles` map. Each bundle holds 3–6 entries (`/App.js`, `/index.js`, `/package.json`, `/public/index.html`, `/styles.css`, ...) as template-literal `code` strings; package versions are declared inside the bundle's `/package.json` string. The 2 extra keys (`next`, `next-ts`) are referenced only by the commented-out presets.ts entries — unreachable at runtime. Per-bundle line ranges → §6a.2.
- **Consumer**: `presets.ts` only (L2).

### 3. constants/languageOptions.ts (132 lines — read fully)

- **Purpose**: static array of 32 `{ id, name }` language entries in online-compiler style (e.g. `Assembly (NASM 2.14.02)` L3–4, `Python (3.8.1)` L115–116, `TypeScript (3.7.4)` L127–128).
- **Imports**: none. **Exports**: default `languageOptions` (L132).
- **Status: DEAD (confirmed).** Project-wide grep for `languageOptions` across all `.ts`/`.tsx`/`.js`/`.json` matches only the declaration (L1) and export (L132) inside this file — zero importers. Unrelated to Sandpack's language set; safe to delete.

## pages/api/ (5 files, 105 lines — legacy Pages Router, all JS)

Shared shape of all five: `import clientPromise from "../../lib/mongodb"` (L1); `db = client.db("cobble")` (addCobble L6, editCobble L7, getCobbles L6, deleteCobble L7 — getCobble.js L7 says `"sondages"`); collection `"cobbles"`; NO `req.method` check (answers any method); catch → `console.error(e)` then `throw new Error(e).message` (throws a string, not an Error). Verbatim bodies, per-route quirks, and the 7-point migration plan → §5.

### 4. pages/api/addCobble.js (21 lines) — LIVE

- **Purpose**: create a cobble — `insertOne({title, preset, files, activeFile, resizeValue})` parsed from `req.body` (L7–15), `res.json(cobble)` (L16).
- **Consumer**: `components/SandEditor.tsx:76` — `fetch("/api/addCobble", ...)` (the only live write path).
- **Quirks**: stores NO user id → ownership gap (any signed-in user can edit/delete any cobble; §5, §7.4). tsconfig `include` lists this file TWICE (§13.2, 13-config-env.md:24–25) — harmless duplication, dropped when the file is migrated.

### 5. pages/api/editCobble.js (32 lines) — LIVE

- **Purpose**: update a cobble — `updateOne({_id: new ObjectId(req.query.id)}, {$set: {title, preset, files, activeFile, resizeValue}})` (L12–25), `res.json(cobble)` (L27).
- **Imports**: `clientPromise` (L1); `ObjectId` from `mongodb` (L2).
- **Consumer**: `components/SandEditorLoaded.tsx:92` — `fetch("/api/editCobble?id=" + cobble._id, ...)`.
- **Quirks**: no auth/ownership check of its own (middleware-only protection, §4); `$set` overwrites all 5 fields unconditionally.

### 6. pages/api/getCobble.js (19 lines) — BROKEN + DEAD

- **Purpose**: fetch one cobble by id — `findOne({_id: new ObjectId(req.query.id)})` (L10–12).
- **BROKEN**: reads `client.db("sondages")` at L7 — every other route uses `"cobble"`, so it would query the wrong database.
- **DEAD**: zero client fetchers of `/api/getCobble` (grep-verified). Live read path is `lib/getCobble.ts`, called from RSC `app/editor/[id]/page.tsx:12` (§5 "Dead routes", 05-api-routes.md:136).

### 7. pages/api/getCobbles.js (14 lines) — DEAD

- **Purpose**: list cobbles — `find({}).limit(20).toArray()` (L7).
- **DEAD**: zero client fetchers of `/api/getCobbles`. Live list path is `lib/getCobbles.ts` from RSC `app/cairn/page.tsx:9`. No sort anywhere → cairn shows the 20 OLDEST cobbles (§7.3).

### 8. pages/api/deleteCobble.js (19 lines) — DEAD

- **Purpose**: delete a cobble by id — `deleteOne({_id: new ObjectId(req.query.id)})` (L10–12).
- **DEAD**: zero client fetchers of `/api/deleteCobble`. Live delete path is the `"use server"` action `lib/deleteCobble.ts`, invoked from `components/CobbleList.tsx:34` (§5 "Dead routes", 05-api-routes.md:140).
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
# 14. Conventions

Observed, grep-verified conventions of the codebase (branch `main`). Paths relative to project root.
Each convention is stated as "the codebase does X" with file:line evidence or a "refs X.Y" pointer to the part that derived it. Exceptions are noted inline.

## 14.1 File & naming

- The codebase uses **PascalCase for component files** — all 14 in `components/` (`AlertMessage.tsx` … `TransitionLink.tsx`); no subdirectories in `components/`.
- **camelCase for non-component modules**: `hooks/` with a `use` prefix (`useMouse.ts`), `lib/` and `pages/api/` verb+noun (`getCobble.ts`, `addCobble.js`), `constants/` plain camelCase (`presetFiles.ts`).
- **Kebab-case only where Next.js mandates it**: route dirs `app/sign-in/`, `app/sign-up/` and reserved file names (`page.tsx`, `layout.tsx`, `template.tsx`, `not-found.tsx`, `globals.css`, `providers.tsx`). No kebab-case module files exist.
- **One component per file**: every `components/` file has exactly one `export default` (grep-verified across all 14). Exception: `SandEditor.tsx` defines two components (outer + inner `SandLayout`) in one file — refs 06b/12a.
- **No index/barrel files**: no `index.*` anywhere in project source (glob; matches only in `node_modules`).
- **Flat layout, no subdirectories** in `components/`, `lib/`, `hooks/`, `constants/`; `app/` has route folders only.
- **Two router generations coexist**: App Router TS in `app/`, legacy Pages Router JS in `pages/api/` (5 files) — refs 00/05.
- **Everything is default-exported**: components, pages, lib functions, hooks, constants (`import getCobbles from '@lib/getCobbles'`). Named exports are only types (e.g. `CobbleServer`, `Preset`).
- Folder layout at a glance:

| Folder | Files | Naming |
|---|---|---|
| `app/` | 14 (pages, layouts, `globals.css`) | Next reserved names + kebab route dirs |
| `components/` | 14 `.tsx` | PascalCase |
| `hooks/` | 4 `.ts` | `use`-prefixed camelCase |
| `lib/` | 4 `.ts` | verb+noun camelCase |
| `constants/` | 3 `.ts` | camelCase |
| `pages/api/` | 5 `.js` | verb+noun camelCase (legacy) |

## 14.2 Component conventions

- The codebase puts **`"use client"` on line 1 of exactly 12 files** (grep):

| File | Status |
|---|---|
| `components/SandEditor.tsx:1` | live |
| `components/SandEditorLoaded.tsx:1` | live |
| `components/CobbleList.tsx:1` | live |
| `components/Navigation.tsx:1` | live |
| `components/ResizablePanel.tsx:1` | live |
| `components/SandPreview.tsx:1` | live |
| `components/TitleCursor.tsx:1` | live |
| `components/TransitionLink.tsx:1` | live |
| `components/PageTransition.tsx:1` | dead — refs 02 |
| `app/ClientLayout.tsx:1` | dead — refs 02 |
| `app/providers.tsx:1` | live |
| `hooks/useDocumentClientSize.ts:1` | live |
- **5 components lack the directive** (`AlertMessage`, `FileTabs`, `FrozenRouter`, `Loader`, `PresetDropdown`) — safe only because they are imported exclusively from client files; 3 of 4 hooks (`useKeyPress`, `useMouse`, `useWindowSize`) likewise — refs 12b.
- **RSC/client split**: every page is a server component (`async function` in `app/cairn/page.tsx:8`, `app/editor/[id]/page.tsx:11`; plain in `app/page.tsx:5`, `app/editor/page.tsx:3`) that imports client components; the client boundary is exactly the `"use client"` files.
- **Prop typing: inline `type XProps = {...}` inside the component file** (`CobbleList.tsx:11`, `SandEditor.tsx:17`, `app/editor/[id]/page.tsx:4`); fully inline in `AlertMessage.tsx:20`.
- **Zero `interface` declarations in source** (grep) — type aliases only, and most are file-local.
- **Domain types live in client components**: `Cobble`/`CobbleServer` (`SandEditorLoaded.tsx:26-35`), `Preset`/`Presets` (`PresetDropdown.tsx:6-8`), `MouseState` (`useMouse.ts:3`); RSC pages import them (`cairn/page.tsx:2`, `editor/[id]/page.tsx:1`) — refs 7a.
- **Mixed import styles**: tsconfig alias `@components/`|`@lib/`|`@hooks/`|`@constants/` (24 imports) coexists with relative `./` (14 imports); `SandEditor.tsx` uses both in one file (`:6` vs `:11`).
- **Quote style is inconsistent**: single quotes in `providers.tsx`/`SandEditor.tsx`/`SandEditorLoaded.tsx`/`PageTransition.tsx`/`ClientLayout.tsx` (incl. the directive), double quotes in the other 7 `"use client"` files and most imports.

## 14.3 Data flow

- **RSC pages call `lib/` directly**: `cairn/page.tsx:9` `await getCobbles()`, `editor/[id]/page.tsx:12` `await getCobble(params.id)`; results typed `unknown`/`unknown[]` and cast via JSON round-trip (`cairn/page.tsx:11`, `editor/[id]/page.tsx:14`) — refs 7a/12b.
- **Client components fetch the legacy API**: exactly 2 `fetch` calls in the codebase — `SandEditor.tsx:76` (POST `/api/addCobble`), `SandEditorLoaded.tsx:92` (POST `/api/editCobble?id=…`) — refs 05.
- **Server actions: one** — `lib/deleteCobble.ts:1` `"use server"`, called directly from `CobbleList.tsx:33-35` with no try/catch, no loading state, no confirm — refs 7c.
- **No Context/Redux**: zero `createContext`, zero redux imports; the only `useContext` is in dead `FrozenRouter.tsx:5` — refs 12a.
- **State = plain `useState`**: 15 usages across 5 files (`SandEditor.tsx` ×6, `SandEditorLoaded.tsx` ×6, `ResizablePanel.tsx:24`, `TitleCursor.tsx:25`, `useKeyPress.ts:4`); no `useReducer` anywhere.
- Three coexisting write paths (refs 7.5): RSC→`lib/` (delete), client→legacy API (add/edit), client→server action (delete); the 3 dead `pages/api` read/delete routes are never called.

## 14.4 Styling

- The codebase uses **plain `className` strings; no `clsx`/`tailwind-merge`** (zero imports — the `classNames={{…}}` hits are NextUI component props, e.g. `CobbleList.tsx:98`) — refs 11.7.
- **Tailwind utilities + 16 inline `style={{…}}`** (Sandpack sizing, `ResizablePanel`, etc.) — refs 11.6.1.
- **No CSS modules; exactly one `.css` file** — `app/globals.css` (54 lines).
- **styled-jsx only in `Loader.tsx:7`** — refs 11.6.2.
- **Always dark, custom breakpoints** (`xs`420/`sm`540/`md`768/`lg`1024, no `xl`/`2xl`) — refs 11.4/11.1.

## 14.5 TypeScript

- The codebase compiles with **`strict: true`** (`tsconfig.json:7`).
- **`allowJs: true`** (`tsconfig.json:5`) exists solely for the 5 legacy JS API routes, which are listed individually in `include` (`tsconfig.json:26` — `addCobble.js` appears twice) — refs 13.2.
- **`@*` alias → `./*`** (`tsconfig.json:22-24`), used as `@components/`/`@lib/`/`@hooks/`/`@constants/`.
- **Mongo docs are untyped**: `lib/` returns raw docs; RSC pages cast via `JSON.parse(JSON.stringify(…))`; `CobbleServer.files` is typed bare `{}` (`SandEditorLoaded.tsx:26-35`) — refs 7a/6b.
- Standard Next defaults: `target: es5`, `noEmit`, `isolatedModules`, `jsx: preserve` (`tsconfig.json:3,9,14,15`).

## 14.6 Error handling

- The codebase does **no response-status checking anywhere**: zero `response.ok`/`res.ok`/`.status` in source (grep); fetch results are used or discarded as-is (response var even reassigned to parsed JSON — `SandEditorLoaded.tsx:106`) — refs 05/6b.
- **Catch blocks throw strings**: API routes `throw new Error(e).message` + `console.error` (all 5 routes); `lib/getCobble.ts:17` `throw new Error(e as string)` — refs 05/6b.
- **`lib/mongodb.ts` throws at load** if `MONGODB_URI` is missing — refs 13.
- **No toast/alert system**: zero `alert(` / `window.alert` / toast library (grep).
- The only feedback UI is the inline **`AlertMessage`** component (`SandEditor.tsx:145-146`, `SandEditorLoaded.tsx:161-162`); delete has no feedback at all — refs 7c.

## 14.7 Other observed conventions

- **Env var naming**: `NEXT_PUBLIC_*` prefix for client-exposed vars (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`), no prefix for server-only (`MONGODB_URI`, `CLERK_SECRET_KEY`); 5 of 8 declared vars are dead, incl. the `NEXI_` typo — refs 13.6.
- **Comments are sparse**: ~79 `//` lines across hand-written source (~3%); all 5 API routes and 3 of 4 lib files have zero comments. Per-file breakdown:

| File | `//` lines | Note |
|---|---|---|
| `constants/presetFiles.ts` | 276 | generated bundle content |
| `constants/presets.ts` | 19 | commented-out presets |
| `components/SandEditorLoaded.tsx` | 12 | commented-out options/imports |
| `components/SandEditor.tsx` | 12 | commented-out imports/props |
| `hooks/useWindowSize.ts` | 8 | |
| `hooks/useDocumentClientSize.ts` | 8 | |
| `components/CobbleList.tsx` | 7 | commented-out per-card animation |
| `lib/mongodb.ts` | 5 | |
| `components/SandPreview.tsx` | 4 | |
| `middleware.ts` | 3 | |
| all `pages/api/*` + `lib/getCobble.ts` + `lib/getCobbles.ts` + `lib/deleteCobble.ts` + `hooks/useMouse.ts` | 0 | |

- **`console` usage: only 8 `console.error` calls**, all inside catch blocks; no `console.log` anywhere: `pages/api/{addCobble:18, editCobble:29, getCobble:16, getCobbles:11, deleteCobble:16}.js`, `lib/{deleteCobble:20, getCobbles:14, getCobble:16}.ts`.
- **No `TODO`/`FIXME`/`XXX`/`HACK` markers** (grep: zero matches).
- **No tests**: no `*.test.*`/`*.spec.*` in source (glob matches only `node_modules`); no test script in `package.json` — refs 13.
- **Dead code is kept in-tree** (e.g. `layoutWorkaround.tsx`, `FileTabs.tsx`, `useKeyPress.ts`) with no deprecation markers — refs 02/12a.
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
# 16. Key excerpts

Verbatim code a reader needs to reconstruct the app's core behavior. Every block is exact source from branch `main` (re-read at write time); line ranges are `file:START–END`. Env var *names* only — no values.

## 16.1 The only auth gate — `middleware.ts` (L1–17)

```ts
import { authMiddleware } from "@clerk/nextjs";
 
// This example protects all routes including api/trpc routes
// Please edit this to allow other routes to be public as needed.
// See https://clerk.com/docs/references/nextjs/auth-middleware for more information about configuring your Middleware
export default authMiddleware({
  publicRoutes: [
    '/',
    '/cairn',
    '/editor',
    '/editor/:id',
  ]
});
 
export const config = {
  matcher: ["/((?!.+\\.[\\w]+$|_next).*)", "/", "/(api|trpc)(.*)"],
};
```

Why it matters: the sole auth layer app-wide — `publicRoutes` open `/`, `/cairn`, `/editor`, `/editor/:id`; the matcher protects every other route (incl. all `/api/*`) with a Clerk session, and no handler does its own auth.
Refs: 04-routing §4.3, 08-auth §8.2, 05-api-routes (auth), 13-config-env.

## 16.2 The persistence core — `lib/` (4 files, 92 lines)

`lib/mongodb.ts` (L1–33):

```ts
import { MongoClient } from 'mongodb'

if (!process.env.MONGODB_URI) {
  throw new Error('Invalid/Missing environment variable: "MONGODB_URI"')
}

const uri = process.env.MONGODB_URI
const options = {}

let client
let clientPromise: Promise<MongoClient>

if (process.env.NODE_ENV === 'development') {
  // In development mode, use a global variable so that the value
  // is preserved across module reloads caused by HMR (Hot Module Replacement).
  let globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>
  }

  if (!globalWithMongo._mongoClientPromise) {
    client = new MongoClient(uri, options)
    globalWithMongo._mongoClientPromise = client.connect()
  }
  clientPromise = globalWithMongo._mongoClientPromise
} else {
  // In production mode, it's best to not use a global variable.
  client = new MongoClient(uri, options)
  clientPromise = client.connect()
}

// Export a module-scoped MongoClient promise. By doing this in a
// separate module, the client can be shared across functions.
export default clientPromise
```

Why it matters: the single shared `MongoClient` singleton — throws at module load if `MONGODB_URI` (name only) is missing, HMR-cached in dev; every read/write path awaits this one promise.
Refs: 07-data §7.1, 13-config-env §13.6, 05-api-routes (MongoDB access).

`lib/getCobble.ts` (L1–19):

```ts
import clientPromise from "./mongodb";
import { ObjectId } from "mongodb";



export default async function getCobble(id: string) {
  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    const cobble = await db.collection("cobbles").findOne({
      _id: new ObjectId(id),
    });
    
    return (cobble)
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }
}
```

Why it matters: the live read-one path (db `"cobble"`, `findOne`); returns `null` for a missing id, which `app/editor/[id]/page.tsx` never handles.
Refs: 07-data §7.3, 06b §3.

`lib/getCobbles.ts` (L1–17):

```ts
"use sever"
import clientPromise from "./mongodb";



export default async function getCobbles() {
  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    const cobbles = await db.collection("cobbles").find({}).limit(20).toArray();

    return (cobbles);
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }
}
```

Why it matters: the live read-list path — `find({}).limit(20)` with **no sort** (cairn shows the oldest 20; the rest are unreachable); line 1 is the inert `"use sever"` typo (not `"use server"`).
Refs: 07-data §7.3, 09-cairn §9.1, 14-conventions.

`lib/deleteCobble.ts` (L1–23):

```ts
"use server"
import clientPromise from "./mongodb";
import { ObjectId } from "mongodb";
import { revalidatePath } from 'next/cache'

export default async function deleteCobble(id: string) {

  try {
    const client = await clientPromise;
    const db = client.db("cobble");

    const cobble = await db.collection("cobbles").deleteOne({
      _id: new ObjectId(id),
    });

    revalidatePath('/cairn')

    return cobble;
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }
};
```

Why it matters: the app's only `"use server"` action — `deleteOne` by `_id` (no `auth()`, no ownership match) followed by `revalidatePath('/cairn')`, the only cache interaction in the codebase.
Refs: 07-data §7.3/§7.4, 09-cairn §9.4, 15-build.

## 16.3 The live legacy API — `pages/api/` (2 files, 53 lines)

`pages/api/addCobble.js` (L1–21, full):

```js
import clientPromise from "../../lib/mongodb";

export default async function addCobble(req, res) {
  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    const { title, preset, files, activeFile, resizeValue } = JSON.parse(req.body);

    const cobble = await db.collection("cobbles").insertOne({
      title,
      preset,
      files,
      activeFile,
      resizeValue,
    });
    res.json(cobble);
  } catch (e) {
    console.error(e);
    throw new Error(e).message;
  }
};
```

Why it matters: the only CREATE path — no `req.method` check, no auth, stores no user id (ownership gap); the catch throws a *string* (`new Error(e).message`).
Refs: 05-api-routes (addCobble), 07-data §7.4, 12c-constants-pages.

`pages/api/editCobble.js` (L1–32, full):

```js
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";

export default async function editCobble(req, res) {
  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    const { id } = req.query;
    const { title, preset, files, activeFile, resizeValue } = JSON.parse(req.body);
    

    const cobble = await db.collection("cobbles").updateOne(
      {
        _id: new ObjectId(id),
      },
      {
        $set: {
          title: title,
          preset: preset,
          files: files,
          activeFile: activeFile,
          resizeValue: resizeValue,
        },
      }
    );

    res.json(cobble);
  } catch (e) {
    console.error(e);
    throw new Error(e).message;
  }
};
```

Why it matters: the only UPDATE path — matches `_id` from the URL query only (no session/ownership check), so any signed-in user can edit any cobble.
Refs: 05-api-routes (editCobble), 07-data §7.4, 12c-constants-pages.

## 16.4 The domain shape — `SandEditorLoaded.tsx` (L26–35)

```ts
export type Cobble = {
  title: string;
  preset: Preset;
  files: {};
  activeFile?: string;
  resizeValue: number;
}
export type CobbleServer = Cobble & {
  _id: string;
}
```

Why it matters: the app-wide cobble doc shape (5 fields + `_id`), exported from a *client* component and imported by `SandPreview`, `CobbleList`, and both editor RSC pages; `files` is typed bare `{}`, not `SandpackFiles`.
Refs: 06b §2, 07-data §7.2, 14-conventions (types-from-client smell).

## 16.5 The preset shape — `constants/`

`constants/presets.ts` (L16–21, the `"react"` entry):

```ts
  "react": {
    template: "react",
    dependencies: {},
    externalResources: ["https://cdn.tailwindcss.com"],
    files: files['react'],
  },
```

Why it matters: one full preset entry — `template` (Sandpack preset), empty `dependencies`, `externalResources` (Tailwind CDN), and `files` pulled from the `presetFiles` map; all 11 active entries follow this shape.
Refs: 06a-editor-presets-preview §1, 12c-constants-pages.

`constants/presetFiles.ts` (L1872–1886, the export map):

```ts
const presetFiles = {
  "react": filesReact,
  "react-ts": filesReactTs,
  "next": filesNext,
  "next-ts": filesNextTs,
  "styled-components": filesStyledComponents,
  "styled-components-ts": filesStyledComponentsTs,
  "framer-motion": filesFramerMotion,
  "framer-motion-ts": filesFramerMotionTs,
  "@react-three": filesReactThree,
  "@react-three-ts": filesReactThreeTs,
  "p5.js": filesP5,
  "typescript": filesTypescript,
  "html-css-js": filesHtmlCssJs,
}
```

Why it matters: the 13-key map of starter bundles (each a `path → { code }` record) — note `"next"`/`"next-ts"` bundles exist here even though those presets are commented out in `presets.ts`, and there is no `"html-css"` bundle.
Refs: 06a-editor-presets-preview §1, 12c-constants-pages.

## 16.6 The client write path — `SandEditor.tsx` (L75–94)

```tsx
        setSaved(true);
        let response = await fetch("/api/addCobble", {
          method: "POST",
          body: JSON.stringify({
            title,
            preset,
            files,
            activeFile,
            resizeValue,
          }),
          headers: {
            Accept: "application/json, text/plain, */*",
            "Description-Type": "application/json",
          },
        });
        let savedCobble = await response.json();
        setError('');
        setSaved(false);
        setMessage('saved! :)')
        setTimeout(() => setMessage(''), 3000);
```

Why it matters: the only create-fetch in the app (guard at L73 — title + loaded `user` — per 06b §1.5) — the response is parsed then discarded with **no `response.ok` check**, and the nonstandard `"Description-Type"` header is never read server-side.
Refs: 06b §1.5, 05-api-routes (caller), 14-conventions (the 2 fetches).

## 16.7 The provider shell — `app/layout.tsx` (L1–34, full)

```tsx
import './globals.css'
import { ClerkProvider } from '@clerk/nextjs';
import { dark } from '@clerk/themes';
import { Inter } from 'next/font/google';
import { Analytics } from "@vercel/analytics/react";
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'Cobbles',
  description: 'Code Editor / Portfolio, built with NextJS 13 (app directory)',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ClerkProvider appearance={{baseTheme: dark}}>
      <html lang="en" className='dark h-full'>
        <head>
        </head>
        <body className={inter.className + ' ' + 'h-full'}>
          <Providers>
            {children}
          </Providers>
          <Analytics />
        </body>
      </html>
    </ClerkProvider>
  )
}
```

Why it matters: the active root layout — `ClerkProvider` (dark base theme, no key props; SDK reads `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`/`CLERK_SECRET_KEY`), Inter font, hardcoded `dark` class, `NextUIProvider` via `Providers`, and `<Analytics />`; the near-duplicate `layoutWorkaround.tsx` is dead.
Refs: 08-auth §8.1, 11-styling (always-dark, Inter), 13-config-env §13.6.

## 16.8 The cairn card grid & delete — `CobbleList.tsx`

Grid classes (L59):

```tsx
          className=" p-4 mb-auto overflow-auto grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
```

Why it matters: the collection wall layout — 1→2→3→4 columns at `sm`/`md`/`lg`, `gap-6`, scrollable; note the leading space inside the class string.
Refs: 09-cairn §9.3, 10-nextui (NextUI-token classes that die with the plugin).

Delete call sites (L33–35, L111):

```tsx
  const onClickDeleteCobble = async (id: string) => {
    await deleteCobble(id)
  }
```

```tsx
                          onClick={() => onClickDeleteCobble(cobble._id)}
```

Why it matters: the whole delete path — a bare `await` of the server action with no confirm, no loading state, no `try/catch`; the button (L108–115) renders only when `isLoaded && user` (L92).
Refs: 09-cairn §9.4, 07-data §7.3 (delete flow).
# 17. Extension recipes

Practical "how to do X **in this codebase**" recipes. All paths relative to project root; every file/line ref verified against branch `main`.

## 17.1 Add a new Sandpack preset

1. `constants/presetFiles.ts` — add a top-level bundle `const filesMyPreset = { "/App.js": { code: `...` }, "/index.js": { code: `...` }, "/package.json": { code: `...` }, ... }` (a `path → { code }` record, the SandpackFiles shape — copy the 5-file set of `filesReact`, lines 1–74). Declare package versions inside the bundle's `/package.json` code string (no preset uses the `dependencies` map).
2. `constants/presetFiles.ts` — add the key to the `presetFiles` export map (lines 1872–1886): `"my-preset": filesMyPreset,`.
3. `constants/presets.ts` — add an entry matching the `react` entry (lines 16–21): `template` (a `SandpackPredefinedTemplate`, type imported at line 1), `dependencies: {}`, `externalResources: []` (or CDN URLs — the 8 react-family presets use `https://cdn.tailwindcss.com`), `files: files['my-preset']`.
4. Nothing else — `PresetDropdown.tsx:23` builds the `/editor` menu from `Object.keys(presets)`, so the new key appears in the dropdown automatically. `Preset` (the key union, `PresetDropdown.tsx:8`) updates implicitly.

Note: the `Presets` type (`presets.ts:4-11`) allows `files: {} | null` — `null` is only used by the commented-out `next` entry; a new preset should always supply `files`.

**Gotchas:** `SandPreview.tsx:20/24/26` does UNGUARDED `presets[cobble.preset]` lookups — any cobble stored under a preset key missing from the map throws on `/cairn` (the commented-out `next`/`next-ts`/`html-css` entries at `presets.ts` L28–40/L91–96 show the failure pattern; refs 6a). The `presetFiles` export map has 13 keys vs 11 active presets (`next`/`next-ts` bundles exist with no active preset; no `html-css` bundle at all) — keep both files in sync (refs 12c). Preset switching in `SandEditor.tsx` REPLACES the whole file tree with the starter bundle — unsaved work is lost, no confirm (refs 6b).

**Refs:** 6a, 12c, 16.5.

## 17.2 Add a new component

1. Create `components/<PascalCaseName>.tsx` — flat layout, no subdirectories (refs 14.1). One component per file, default export.
2. Add `"use client"` on line 1 **only if** it uses state/effects/listeners. 5 live components (`AlertMessage`, `FileTabs`, `FrozenRouter`, `Loader`, `PresetDropdown`) omit it safely because every importer is a client component (refs 14.2).
3. Inline `type MyComponentProps = {...}` in the file (zero `interface` declarations in the codebase; refs 14.2).
4. Style with plain `className` strings (Tailwind utilities); no `clsx`/`tailwind-merge` — zero imports in the codebase (refs 14.4). Always-dark: no `dark:` variants; custom breakpoints `xs`420/`sm`540/`md`768/`lg`1024, no `xl`/`2xl` (refs 13.5).

Minimal skeleton (modeled on `AlertMessage.tsx` — note: no `React` import needed, automatic JSX runtime):

```tsx
type MyComponentProps = {
  label: string;
}

export default function MyComponent({ label }: MyComponentProps) {
  return (
    <div className="p-4">{label}</div>
  )
}
```

**Gotchas:** quote style is inconsistent repo-wide (single in `SandEditor.tsx`, double in most other files) — match the file you're editing, not a convention (refs 14.2).

**Refs:** 14.1, 14.2, 14.4, 12a.

## 17.3 Add a new page/route

1. Create `app/<route>/page.tsx` — a server component by default (`export default function Page()`, `async` if fetching); no `"use client"` (refs 14.2). Dynamic route: `type PageProps = { params: { id: string } }` as in `app/editor/[id]/page.tsx:4-8`.
2. Data: call `lib/` helpers directly from the RSC page — `await getCobble(params.id)` / `await getCobbles()` — then cast the raw doc(s) with the JSON round-trip: `const cobble: CobbleServer = JSON.parse(JSON.stringify(cobbleRaw))` (`app/cairn/page.tsx:9-11`, `app/editor/[id]/page.tsx:12-14`; refs 14.3).
3. If the route should be **public** (no Clerk session required): add it to `publicRoutes` in `middleware.ts:7-12` (currently `'/'`, `'/cairn'`, `'/editor'`, `'/editor/:id'`); everything else is already session-gated by the matcher at line 16 (refs 04, 16.1).
4. Internal navigation links: use `components/TransitionLink.tsx` (wraps `next/link` + the 250ms `.page-transition` fade; the 3 links in `Navigation.tsx:21/24/27` are the only usage) (refs 12a, 11).

**Gotchas:** there is no not-found convention for missing docs — `app/editor/[id]/page.tsx` passes a `null` cobble straight to `SandEditorLoaded`, which throws (refs 6b, 7a); `app/not-found.tsx` only catches unmatched routes. Every page automatically gets `Navigation` via the root `app/template.tsx`.

**Refs:** 14.2, 14.3, 04, 12a.

## 17.4 Add a new data field to Cobble

The 5 touch points:

1. **Types** — `Cobble` / `CobbleServer` in `components/SandEditorLoaded.tsx:26-35` (the only type site; imported by `SandPreview`, `CobbleList`, `app/cairn/page.tsx:2`, `app/editor/[id]/page.tsx:1`).
2. **Write routes** — `pages/api/addCobble.js`: add the field to the `JSON.parse(req.body)` destructure (L7) and the `insertOne` object (L9-15); `pages/api/editCobble.js`: same in the `$set` (L8, L12-25). The `lib/` read helpers need **no** change — they return raw docs and the RSC pages' JSON round-trip carries new fields through automatically (refs 07).
3. **Editor state + save body** — both editors POST the same 5-field body: `SandEditor.tsx:76-84` and `SandEditorLoaded.tsx:92-100` — add the field to both `JSON.stringify({...})` bodies. If it's editor state, declare it like `resizeValue` (`SandEditor.tsx:63`, `SandEditorLoaded.tsx:67`, seeded from `cobble.<field>` in the Loaded variant) and add it to the `saveCobble` `useCallback` deps (`:108` / `:124`).
4. **`SandPreview.tsx`** — no change unless the field is displayed: it reads only `cobble.files` and `presets[cobble.preset]` (refs 6a).
5. **Ownership context** — if the field is user-scoped (e.g. `userId`), follow the 7-point ownership plan: server-side `auth()` in the write routes (a client-sent `user.id` is spoofable), match `{ _id, userId }` in edit/delete, read filters, one-time backfill (refs 7.4).

**Gotchas:** the canonical doc types live in a *client* component (code smell — moving them to `lib/` is the clean fix; refs 7.2, 14.2); `files` is typed bare `{}`, not `SandpackFiles` (refs 7.2); `editCobble.js` `$set` overwrites all fields unconditionally (refs 12c); docs carry no timestamps and no owner today (refs 7.2).

**Refs:** 7.2, 7.4, 05, 6a, 6b, 16.4, 16.6.

## 17.5 Add a new API route

**The codebase way (what exists today — legacy Pages Router):**

1. Create `pages/api/<verbNoun>.js` (camelCase, e.g. `myCobble.js`), plain JS: `export default async function myCobble(req, res)`.
2. `import clientPromise from "../../lib/mongodb"`; `const db = client.db("cobble")`; collection `"cobbles"` (all 5 existing routes share this).
3. **Add the file to the `include` list at `tsconfig.json:26`** — `allowJs` is on and each `pages/api/*.js` file is listed individually (`addCobble.js` appears twice); a new `.js` file is not type-checked/bundled into the program without an entry.
4. Follow the shared body shape: `try { ... } catch (e) { console.error(e); throw new Error(e).message; }` (refs 12c, 16.3).
5. Client side: `fetch("/api/myCobble", { method: "POST", body: JSON.stringify({...}) })` with no `response.ok` check, matching `SandEditor.tsx:76` / `SandEditorLoaded.tsx:92` (refs 05, 14.6).

**The RECOMMENDED way (per the 7-point migration plan, refs 05):**

1. Create `app/api/<name>/route.ts` with `export async function POST(req: NextRequest)`; `await req.json()` for the body; `return Response.json(x)`.
2. Query params via `req.nextUrl.searchParams.get("id")` (or `ctx.params` in a dynamic `app/api/<name>/[id]/route.ts`).
3. Client fetch URLs stay identical — both routers serve `/api/<name>` (refs 05, point 6).

**Gotchas:** the legacy pattern's quirks are what a new route inherits: **no `req.method` check** (answers GET/POST/PUT/DELETE identically), the catch **throws a string** (`new Error(e).message`), and **no auth of its own** — protection is solely the Clerk middleware matcher `"/(api|trpc)(.*)"`, and no handler checks the session or ownership (refs 05, 16.1). `lib/mongodb.ts` throws at module load if `MONGODB_URI` is missing (refs 13.6).

**Refs:** 05, 12c, 13.2, 16.3.

## 17.6 Add a new hook

1. Create `hooks/<camelCase>.ts` with a `use` prefix (refs 14.1).
2. Default-export the function (`export default function useMyThing()`); if you need a type, use a `type` alias in the file (zero `interface`s; refs 14.2).
3. **No `"use client"` needed** if every importer is a client component — 3 of the 4 existing hooks (`useKeyPress`, `useMouse`, `useWindowSize`) omit it; only `useDocumentClientSize.ts:1` has the directive (refs 12b). Add it only if the hook might be imported from a server component.
4. For viewport size, prefer `useDocumentClientSize` (`@hooks/useDocumentClientSize`, returns `{ width, height }`) over raw `window` — it is the codebase's local-size hook, powering the `width > 768` file-explorer gate in both editors (`SandEditor.tsx:232`, `SandEditorLoaded.tsx:243`) (refs 11, 12b).

Skeleton (modeled on `useWindowSize.ts` — SSR-safe `undefined` initial state + resize listener):

```ts
import { useEffect, useState } from 'react';

type MyState = {
  value: undefined | number,
}

export default function useMyThing() {
  const [state, setState] = useState<MyState>({ value: undefined });

  useEffect(() => {
    function handle() {
      setState({ value: window.innerWidth });
    }
    window.addEventListener("resize", handle);
    handle();
    return () => window.removeEventListener("resize", handle);
  }, []);
  return state;
}
```

**Gotchas:** hooks lacking `"use client"` load only because every importer is a client component — fragile if ever imported from an RSC (refs 12b, finding 3); `useDocumentClientSize` measures `documentElement` on init but `window` on resize, so values can diverge (refs 12b, finding 2).

**Refs:** 12b, 14.1, 14.2, 11.
# 18. Gotchas

Severity tags: `build` (build/startup/type-safety/code quality), `data` (persistence, auth, data integrity), `perf`, `dead-code`, `UX`.

| # | Gotcha | Severity | Refs | Location |
|---|--------|----------|------|----------|
| 1 | `pages/api/getCobble.js` reads db `"sondages"` while all other code uses `"cobble"` — broken, and it has zero client fetchers (dead) | dead-code | 01, 05, 12c, 15 | pages/api/getCobble.js:7 |
| 2 | 3 of 5 legacy API routes are dead (`getCobble`, `getCobbles`, `deleteCobble`) — orphaned duplicates of the `lib/` helpers; nothing fetches them | dead-code | 01, 05, 12c, 07 | pages/api/{getCobble,getCobbles,deleteCobble}.js |
| 3 | Live routes `addCobble`/`editCobble` do no `req.method` check (answer any HTTP method) and no auth/ownership check of their own — protection is solely the Clerk middleware matcher | data | 04, 05, 07, 08 | pages/api/addCobble.js, pages/api/editCobble.js |
| 4 | Cobble docs store NO user id → any signed-in user can edit/delete any cobble (ownership gap; reads are a global gallery) — owner: accepted for a single-user site (no other Clerk logins); if opened up, backfill ownership to the owner | data | 05, 07, 08 | pages/api/addCobble.js:9-15; pages/api/editCobble.js:12-25; lib/deleteCobble.ts:12-14 |
| 5 | `getCobbles` has NO sort → cairn shows the 20 OLDEST cobbles, the rest unreachable; the 20-cap is hardcoded in the lib, not the page | data | 07, 09, 12c | lib/getCobbles.ts:10 |
| 6 | No MongoDB indexes anywhere (only the implicit `_id` index) | data | 07 | lib/mongodb.ts (no index creation) |
| 7 | CobbleList delete has no confirm dialog, no loading state, no `try/catch` — a failed delete is an unhandled promise rejection in the client console | UX | 07, 09 | components/CobbleList.tsx:33-35, 111 |
| 8 | Dead island: `layoutWorkaround`→`ClientLayout`→`FrozenRouter`←`PageTransition` — `app/template.tsx:2` imports `PageTransition` but never renders it — owner: transition experiments (Next 14 + motion); deletion planned in branch `feat/update` | dead-code | 01, 12a | app/layoutWorkaround.tsx, app/ClientLayout.tsx, components/FrozenRouter.tsx, components/PageTransition.tsx |
| 9 | `FileTabs`, `languageOptions`, `useKeyPress` are dead (zero importers repo-wide) | dead-code | 01, 12a, 12b, 12c | components/FileTabs.tsx, constants/languageOptions.ts, hooks/useKeyPress.ts |
| 10 | `public/img/pf/` — 47 images referenced by NO source file (portfolio half unbuilt); root `presets/` holds 5 EMPTY subdirs (`@react-three`, `framer-motion`, `html-css-js`, `p5`, `styled-components`) — owner: `img/pf` = image storage for a portfolio cobble on prod (acknowledged not ideal); `presets/` subdirs = WIP for a new preset implementation (editable files) | dead-code | 01 | public/img/pf/, presets/ |
| 11 | `"use sever"` typo — inert bare string, not a valid directive | dead-code | 01, 12b | lib/getCobbles.ts:1 |
| 12 | tsconfig `include` lists `pages/api/addCobble.js` twice (harmless duplication, dropped on migration) | build | 13, 12c | tsconfig.json:24-25 |
| 13 | 5 of 8 `.env.local` vars are dead: `COBBLES_API_URL` + all 4 Clerk URI vars, incl. the `NEXI_`-not-`NEXT` typo in `NEXI_PUBLIC_CLERK_AFTER_SIGN_IN_URL` — owner: `NEXI_` confirmed as a typo for `NEXT_` | dead-code | 13, 08, 14 | .env.local (names only) |
| 14 | Guests have NO visible sign-in entry point — no nav link, no `SignInButton`/`SignUpButton`; `/sign-in` reachable only by typing the URL | UX | 08 | components/Navigation.tsx |
| 15 | Zero server-side Clerk helpers anywhere (`auth()`/`currentUser()`/`getAuth()` = zero matches) — every session check is client-side `useUser` (spoofable) | data | 08, 07 | app-wide (no matches) |
| 16 | node_modules drift: disk has a full `@heroui/*` 2.4.x set + `framer-motion` 12.23.24 and NO `@nextui-org/` dir, while the lockfile pins `@nextui-org/react` 2.1.13 and package.json says `framer-motion ^10.16.4` → `next build` from the checked-out state is expected to fail — owner: last pushed `main` (the online version) built successfully; drift is local-only | build | 10, 15 | node_modules/ vs package-lock.json |
| 17 | 7 NextUI-theme utility classes die when the `nextui()` plugin is removed (`text-default-500`, `from-primary-100`, `from-primary-300 to-primary-400`, `text-tiny` ×2, `shadow-medium`) plus the `--navbar-height:3rem` internal-var override | build | 10, 11 | SandEditor.tsx:180; SandEditorLoaded.tsx:195; Navigation.tsx:14; CobbleList.tsx:80, 99, 134; TitleCursor.tsx:50 |
| 18 | `.container` rule is dead (no element has `class="container"`; the transition target is `id="container"`) → the `.page-transition` fade is instant, not 250ms-animated | UX | 11 | app/globals.css:46-50; app/template.tsx:10; components/TransitionLink.tsx:19-26 |
| 19 | `--background-start-rgb`/`--background-end-rgb` defined but never consumed; `prefers-color-scheme: dark` block is a no-op (identical values to the base) | dead-code | 11 | app/globals.css:7-9, 12, 14-16 |
| 20 | JS `width > 768` gate in both editors duplicates the Tailwind `md` breakpoint in client-measured code | build | 11, 12b | SandEditor.tsx:232; SandEditorLoaded.tsx:243 |
| 21 | TitleCursor `animation` prop is declared + defaulted but never read — no-op API ('none'/'bump'/'flow' make no behavioral difference) | dead-code | 12a | components/TitleCursor.tsx:9 |
| 22 | TitleCursor renders `length` FULL-TITLE layers (whole title repeated N times, not per-character) | perf | 12a | components/TitleCursor.tsx:26, 41 |
| 23 | Unused imports in live files: `useDragControls` + `width` (ResizablePanel), bare `React` ×3 (CobbleList/PresetDropdown/SandPreview), `PresetDropdown` default (SandEditorLoaded), `CardFooter` (CobbleList), `Link` (Navigation), sandpack symbols + `Suspense` (SandEditor), `Sandpack`/`SandpackConsole` (SandEditorLoaded), `savedCobble` var (SandEditor:90), `cardVariants` (CobbleList:16-28), PageTransition hooks | dead-code | 12a, 10, 12b | ResizablePanel.tsx:3, 23; CobbleList.tsx:2-3; PresetDropdown.tsx:1; SandPreview.tsx:3; SandEditorLoaded.tsx:3, 6; SandEditor.tsx:2-3, 55, 90; Navigation.tsx:3; CobbleList.tsx:16-28 |
| 24 | Domain types `Cobble`/`CobbleServer` are exported from a CLIENT component and imported by RSC pages (works only because type-only); `files` is typed bare `{}`, not `SandpackFiles` | build | 07, 12a, 12b, 06b | components/SandEditorLoaded.tsx:26-35 |
| 25 | `activeFile` is NOT restored on load (`options.activeFile` commented out) — users reopen saved cobbles on the default file | UX | 06b | components/SandEditorLoaded.tsx:354 |
| 26 | No not-found handling in `/editor/[id]` — a missing id makes `getCobble` return `null`, which flows into `SandEditorLoaded` and throws on `cobble.title` (500) | UX | 06b, 07, 17 | app/editor/[id]/page.tsx |
| 27 | Catch blocks do `throw new Error(e).message` — they throw a STRING, not an `Error` | build | 05, 12c, 06b | pages/api/{addCobble:18, editCobble:29, getCobble:16, getCobbles:11, deleteCobble:16}.js; lib/getCobble.ts:17 |
| 28 | Preset switch in `SandEditor` REPLACES the whole file tree with the starter bundle — all unsaved work is lost, no confirmation dialog | UX | 06b, 17 | components/SandEditor.tsx:323-325 |
| 29 | No `response.ok` checks anywhere — a failed save is silently discarded while the UI shows "saved! :)" for 3s | data | 05, 06b, 14 | components/SandEditor.tsx:75-94; components/SandEditorLoaded.tsx:91-107 |
| 30 | CobbleList per-card `key={id + cobble.title}` concatenates the array INDEX — unstable key; reordering/inserting re-keys cards | perf | 09, 12a | components/CobbleList.tsx:66 |
| 31 | N `SandpackProvider`s + N preview iframes on one page (one `SandPreview` per card) — the dominant perf cost of `/cairn`; pagination multiplies it | perf | 09, 6a | components/CobbleList.tsx:147-150; components/SandPreview.tsx |
| 32 | Stale `.next/` (291 MB) in the checkout predates the node_modules drift — not a reliable indicator of current state | build | 00, 15 | .next/ |
| 33 | `revalidatePath('/cairn')` in the delete action is the ONLY cache interaction in the codebase — no other revalidation exists | data | 15, 09 | lib/deleteCobble.ts:16 |
| 34 | No tests, no CI, no Prettier; Node version unpinned (no `.nvmrc`/`engines`; Next 14.1 requires >=18.17.0) | build | 15, 13 | package.json |
| 35 | 3 of 4 hooks lack `"use client"` (`useMouse`, `useWindowSize`, `useKeyPress`) — they load only because every importer is a client component; fragile if ever imported from an RSC | build | 12b | hooks/useMouse.ts, hooks/useWindowSize.ts, hooks/useKeyPress.ts |
| 36 | `useDocumentClientSize` measures `documentElement` on init but `window` on resize — values can diverge (e.g. scrollbars) | UX | 12b, 06b | hooks/useDocumentClientSize.ts:13-14, 22-25 |
| 37 | `lib/` helpers return untyped raw Mongo docs; the `CobbleServer` cast happens via a JSON round-trip in the RSC pages — owner: `lib/` should return typed docs | build | 12b, 06b, 07 | app/editor/[id]/page.tsx:14; app/cairn/page.tsx |
| 38 | SandPreview `disabled` prop is declared and passed `true` but never used | dead-code | 6a, 12a | components/SandPreview.tsx:10; components/CobbleList.tsx:149 |
| 39 | UNGUARDED `presets[cobble.preset]` lookup — a cobble stored under a commented-out preset key (`next`/`next-ts`/`html-css`) throws; a bad doc can take down the whole `/cairn` page via the RSC error boundary | data | 6a, 17, 09 | components/SandPreview.tsx:20, 24, 26 |
| 40 | SandEditorLoaded reassigns the `response` variable to the parsed JSON (same var held the fetch response) | build | 05 | components/SandEditorLoaded.tsx:106 |
| 41 | Missing `MONGODB_URI` crashes the app at module load (throws in `lib/mongodb.ts`) — no env validation beyond this one | build | 13, 17, 15 | lib/mongodb.ts:3-5 |
| 42 | `editCobble.js` `$set` overwrites all 5 fields unconditionally — no per-field merge, so a partial save clobbers other fields | data | 12c, 17 | pages/api/editCobble.js:12-25 |
| 43 | Cobble docs carry no timestamps — there is no sort key other than insertion order (`_id`), which blocks sane sort/pagination | data | 07, 09 | schema (components/SandEditorLoaded.tsx:26-35) |
| 44 | Card chrome quirks: the signed-in title row is a plain div (NOT a link) while the guest title row IS the link, and the title/chip/delete/open bar sits `absolute bottom-0 z-10` over the live preview | UX | 09 | components/CobbleList.tsx:80, 116-127, 130-142 |
| 45 | Cairn empty state is a bare `<p>` — "zero cobbles" is indistinguishable from a fetch failure | UX | 09 | app/cairn/page.tsx:13-16 |
| 46 | SandPreview uses `theme="dark"` (a string) while both editors use `nightOwl` — inconsistent Sandpack theming | UX | 6a | components/SandPreview.tsx:23 |

# 19. Open questions — owner answers (2026-11-28/29)

1. Origin of the dead island (`layoutWorkaround`/`ClientLayout`/`FrozenRouter`/`PageTransition`)?
   → **Resolved**: owner's experiments to make page transitions work in Next 14 + motion. To be deleted in branch `feat/update`. (refs 01, 12a)
2. The 47 unreferenced images in `public/img/pf/`, and the 5 empty `presets/` subdirs?
   → **Resolved**: images are from the owner's first portfolio cobble on prod — quick image storage (acknowledged as not the best way). The `presets/` subdirs were preparation for a new preset implementation storing presets as editable files. (refs 01)
3. The `trpc` entry in the middleware matcher — any tRPC usage?
   → **Resolved**: from sample code; no actual usage. Confirmed vestigial. (refs 04)
4. Disk `node_modules` (`@heroui` 2.4.x) vs lockfile (`@nextui-org` 2.1.13) — which is canonical?
   → **Resolved**: the project may have been mid-migration to HeroUI. Decision: remove both NextUI and HeroUI completely and replace with custom components. (refs 10, 15)
5. Will the `app/api` migration (refs 05) and the ownership plan (refs 07) be executed?
   → **Resolved**: ownership not needed — single-user site, no other Clerk logins enabled. If opened to more users later, backfill ownership to the owner for every cobble first. (refs 05, 07)
6. Is `NEXI_` (in `NEXI_PUBLIC_CLERK_AFTER_SIGN_IN_URL`) an older app name?
   → **Resolved**: typo — should be `NEXT_`. (refs 13, 08)
7. Why do client saves send the nonstandard `"Description-Type"` header the server never reads?
   → **Resolved**: no reason; likely unnecessary (removal candidate). (refs 05)
8. Is the `CobbleServer` JSON round-trip cast in the RSC pages intentional?
   → **Resolved**: `lib/` should return typed docs instead. (refs 12b, 06b)
9. Why keep dead `next`/`next-ts` bundles in `presetFiles.ts` while `html-css` is absent?
   → **Resolved**: kept in case the owner wants to add them back. (refs 6a, 12c)
10. Preset-switch data loss: `SandEditor` replaces the file tree with the new preset's starter files on switch (unsaved work lost, no confirm — §18 row 28). The docs attribute the sandbox update to Sandpack behavior: a changed `files` prop on `SandpackProvider` syncs into the running sandbox. **RESOLVED (2026-12-01)**: verified directly against the installed `@codesandbox/sandpack-react` 2.20.0 dist (not just the docs):
    - `useFiles` (`dist/index.mjs:2078`) runs a `useEffect` on `[props.files, props.customSetup, props.template]` (L2082–2089) that, after mount, calls `setState(getSandpackStateFromProps(props))` — a hard overwrite of the entire file-state, discarding edits.
    - `getSandpackStateFromProps` (L1365–1431) re-derives files/activeFile and sets `shouldUpdatePreview: true` (L1429); `useClient`'s `watchFileChanges` effect (L1980+) then pushes the state into the live sandbox via `client.updateSandbox({ files, template })` (L2001–2004 immediate / L2018–2021 delayed). `updateSandbox` is a real `SandpackClient` API.
    - `combineTemplateFilesToSetup` (L1467–1495) spreads `baseTemplate.files` first, then `files` — files win on path conflicts; other template files survive.
    - `SandEditor.tsx`: `preset` state (L321); `onChangePreset` → `setPreset` (L323–325); `SandpackProvider` (L329–349) receives `files={presets[preset].files}` (L339) and `template={presets[preset].template}` (L341) with NO `key` prop — preset switch re-renders the same provider with new files/template.
    → **Resolved**: data loss is **(a) library `files`-prop sync** (state overwrite + `updateSandbox` push) — not (b) remount, not (c). The installed dist is authoritative; official docs (sandpack.codesandbox.io) are silent on post-mount files sync, so no contradiction. (refs 06b)
11. Was an actual `next build`/`npm ci` recovery from the node_modules drift ever confirmed?
   → **Resolved**: the last pushed `main` is the online version and its build succeeded — the drift is a local-only issue (local `node_modules` out of sync with the lockfile). (refs 15)
12. What was `COBBLES_API_URL` intended for?
   → **Resolved**: self-referencing API base URL. (refs 13)

# 20. Branch `feat/update` — migration state (verified 2026-12-02, HEAD `4e0d716`)

Sections §1–19 describe `main` only. `feat/update` was mentioned there exactly once
(§18 row 8, the dead-island deletion — indeed done). This section is a fresh read of
the branch: what is done, what is needed, what is not done. It supersedes the prior
migration note where the note was imprecise (corrections included). The pre-snapshot
references below were verified against `feat/update` at HEAD `294c4e3`; the post-snapshot
steps (Steps 2–19, 2026-12-02) are re-read against disk on `feat/update` at HEAD `4e0d716`.

## 20.1 Branch snapshot

- 28 commits ahead of `main` (10 pre-migration + 18 Steps 2–19), `2025-10-22` → `2026-12-02`.
  HEAD `4e0d716` ("step 19: PresetDropdown: wire selected display", 2026-12-02).
- Branch is **checked out** — the working tree is on `feat/update` (checked out in Step 1;
  `main` was never re-checked out). Working tree: only untracked bridge files
  (`.plan/PLAN.md`, `.plan/CONTEXT.md`, `.plan/HANDOFF.md`, `.plan/cobbles-context.md`,
  `.plan/.context-parts/`) — no uncommitted tracked modifications
  (Step 20 final gate, 2026-12-02).
- Diff vs `main`: **63 files changed, +2 090 / −8 677**. Bulk of deletions:
  `package-lock.json` −8 193 lines (replaced by `bun.lock`, +1 222 lines), the dead-island
  files, `next.config.js` (→ `next.config.ts`). `constants/presetFiles.ts` (1 888 lines — the
  old preset registry) is **unchanged**. `pages/api/` (5 routes) is **unchanged**.
  `tailwind.config.js` is deleted (Step 8).
- **No build has been run on the branch** (`bun install` / `next build` — status unknown).
  Step 20 final gate: `tsc --noEmit` delta vs baseline is **EMPTY** — 5 known presets
  residuals identical (`App.p.tsx` TS2503, `index.p.tsx` TS2307 + TS2345,
  `react-ts/index.ts` TS1192, `react/index.ts` TS1192); Step-1 noise (CobbleList TS2322,
  SandEditorLoaded TS2307, `Dropdown_d` TS2322) all gone.
- Owner intent for this branch (per .plan/CONTEXT.md, 2026-11-29 decisions): remove the NextUI
  and HeroUI paths entirely and replace with custom components; dead island deleted;
  single-user site — ownership not required.

## 20.2 Done — verified per commit

| # | Commit | What (verified) |
|---|--------|-----------------|
| 1 | `91b0f39` 2025-10-22 | Next 16.0.0 + React 19.2.0; file-based preset scaffolding: `presets/react/` as real files (`files/*.jsx`, `files/public/index.html`), `presets/react/index.ts` (building a path → `{code}` map), `presets/index.ts` registry skeleton; `bun.lock` introduced; `tsconfig.json` rewritten |
| 2 | `253691f` 2025-10-22 | NextUI → HeroUI: `@nextui-org/react` removed, `@heroui/react` added; `middleware.ts` (17 lines, Clerk) **deleted** and replaced by `proxy.ts` (16 lines, same clerkMiddleware logic); `bun.lock` migration begins |
| 3 | `92a6e4b` 2025-10-22 | Tailwind v4: `@import 'tailwindcss'` in `globals.css`, `@tailwindcss/postcss` in package.json, `postcss.config.js` switched to the v4 plugin |
| 4 | `ec9286e` 2026-05-11 | Preset file conversion, **halfway**: `Globals.d.ts` created (module declarations — only `*.p.html`, `*.pcss`, `*.p.json`); `next.config.js` → `next.config.ts` (Turbopack `raw-loader` rules for `*.p.*` / `*.pcss`); `package-lock.json` deleted (8 193 lines); `proxy.ts` → `proxyy.ts` (rename only — see gap 20.3.3-7); `presets/react/index.ts` reworked to raw `*.p.*` imports; `presets/react-ts/` files added (`App.p.tsx`, `index.p.tsx`, `package.p.json`, `tsconfig.p.json`, `public/index.p.html`, `styles.pcss`); `presets/react-ts/index.ts` written |
| 5 | `9586739` 2026-05-22 | Navigation de-HeroUI-fied: plain `<div>` + `<ul>`, `TransitionLink`; `--navbar-height` override and `from-primary-100` class removed |
| 6 | `c1f44bf` 2026-05-22 | Route groups: `app/(main)/` created (home/editor(/[id])/cairn/sign-in/sign-up/template/layout); **dead island deleted** — `layoutWorkaround`, `ClientLayout`, `FrozenRouter`, `PageTransition`, `FileTabs` (§18 row 8, row 9 — confirmed gone); `tsconfig.json` rewritten (paths `@*` → `./*`, no double-include); **embed route created** (`app/embed/layout.tsx` + `app/embed/[id]/page.tsx` — see gaps); **`tsconfig copy.json` committed** — 51-line orphaned duplicate (accidental) |
| 7 | `affaf4a` 2026-06-12 | Custom `components/ui/Button` + `Chip` (bare CSS classes); `FileTabs.tsx` dead file removed |
| 8 | `4ce749f` 2026-11-27 | **HeroUI removed entirely** — `@heroui/react` not in package.json; custom `ui/` started: `Card`, `Input`, `Dropdown`, `Dropdown_d` (debug duplicate); `lib/getCobbles.ts` "use sever" typo → `"use server"` |
| 9 | `294c4e3` 2026-11-27 | Card component (unstyled `<div>` shell) |

Also along the way: `(main)/editor/[id]/page.tsx`, `(main)/cairn/page.tsx`, `(main)/page.tsx` etc.
moved into the group with minor edits; `app/globals.css` → `app/(main)/globals.css` (same content,
140 lines); `public/img/pf/` images unchanged; `pages/api/` untouched; cleanup kept going (Navigation, TitleCursor → `blue` classes, `motion` from `framer-motion`).

Note the net effect of the whole branch on the NextUI/HeroUI story: NextUI → HeroUI → none
(`91b0f39` → `253691f` → `4ce749f`). The `253691f` HeroUI step was intermediate.


### Steps 2–19 (2026-12-02, verified against disk at HEAD `4e0d716`)

| Step | Commit | What (verified) |
|---|--------|-----------------|
| 2 | `2f33ce2` | `next.config.ts`: `module.exports` → typed `export default` (Turbopack rules unchanged) |
| 3 | `5948c37` | `proxyy.ts` → `proxy.ts` (100% rename, clerkMiddleware unchanged); `tsconfig copy.json` deleted |
| 4 | `bcc9ae8` | `Globals.d.ts`: `*.p.jsx` / `*.p.tsx` declarations; `tsconfig.json` `exclude` → `["node_modules", "presets/**"]` |
| 5 | `0242904` | `app/(main)/layout.tsx`: unused `reactTs` import + `console.log` removed; `app/embed/layout.tsx`: unused import removed (missing `./globals.css` import deliberately kept) |
| 6 | `f806579` | `presets/react-ts/index.ts`: extensionless `.p` → `.p.tsx`; `tsconfig.json`: `allowImportingTsExtensions: true` |
| 7 | `003e437` | `SandEditorLoaded.tsx`: `@heroui/react` import → `./ui`; call sites migrated to simplified API (no `color`/`radius`/`size`/`variant`/`text-default-500`/`onValueChange`) |
| 8 | `36a7f2e` | `tailwind.config.js` deleted; `globals.css`: `@custom-variant dark` + `@theme` (xs 420 / sm 540 / md 768 / lg 1024 / radius-2xl / blur-sm) |
| 9 | `a0f6da0` | `globals.css`: invalid `rgba(f,f,f,.2)` removed; `.hero h1` restyled; transition revived (`#container` 250ms fade/blur; `.page-transition` opacity + filter); dead `.container`/`--background-start-rgb`/`--background-end-rgb` removed; `.chip` → small pill; `.input` → flat flex slot; `.end-content` → plain flex slot |
| 10 | `d132867` | `ui/Card.tsx`: renders children + `className?`; `CobbleList.tsx`: `isFooterBlurred` + dead `cardVariants`/token classes removed (overlay → `bg-linear-to-r to-black backdrop-blur-sm`) |
| 11 | `0666f08` | `ui/Button.tsx` (optional className; color union `primary`\|`default`\|`danger`); `ui/Chip.tsx` (optional className); `.button`: :active translateY + :focus-visible outline + :disabled |
| 12 | `46e2f1f` | `AlertMessage.tsx`: `framer-motion` → `motion/react` |
| 13 | `d35a5fd` | `CobbleList.tsx`: `framer-motion` → `motion/react` |
| 14 | `9fa4a66` | `ResizablePanel.tsx`: `framer-motion` → `motion/react` |
| 15 | `7cbadca` | `SandEditorLoaded.tsx`: `framer-motion` → `motion/react` |
| 16 | `cff9c6b` | `TitleCursor.tsx`: `framer-motion` → `motion/react` |
| 17 | `02d0b92` | `package.json`: `framer-motion` dropped (`motion` kept) |
| 18 | `e061b67` | `ui/Dropdown.tsx` rewritten (controlled `selected`, outside-click/Escape close, listbox roles); `Dropdown_d.tsx` deleted; `.dropdown` styles in `globals.css` |
| 19 | `4e0d716` | `PresetDropdown.tsx`: controlled `selected={selectedOption}` + `onSelect`; commented HeroUI block removed |

## 20.3 Verified gaps — what's needed

### 20.3.1 Preset file system (not wired in)

| # | Gap | Where |
|---|-----|-------|
| 1 | `presets/react-ts/index.ts` imports `./files/App.p` + `./files/index.p` (extensionless — files are `App.p.tsx` / `index.p.tsx`), while `presets/react/index.ts` uses full `.p.jsx` extensions. Both patterns resolve via the Turbopack `*.p.*` raw-loader rule (paths containing `.p.` match the glob), so the extensionless imports are likely not a hard runtime error — but they are inconsistent and **unverified end-to-end** | `presets/react-ts/index.ts:3-4`, `presets/react/index.ts:2-3` |
| 2 | `Globals.d.ts` declares only `*.p.html`, `*.pcss`, `*.p.json` (`// declare module '*.p.js';` commented out). No declarations for `*.p.jsx`/`*.p.tsx` — and the react-ts `.p.tsx` files are **included in `tsconfig` (`**/*.tsx`) and get type-checked** by `next build`'s `tsc`: `index.p.tsx` imports `./styles.css` and `./App` — no declaration for `./styles.css` (TS7016-style) and `./App` does NOT resolve to `App.p.tsx` (the base name is `App.p`). This is a real type-check failure waiting to happen even if Turbopack raw-loads the contents fine | `Globals.d.ts`, `presets/react-ts/files/*.p.tsx`, `tsconfig.json` |
| 3 | `next.config.ts` uses `module.exports` in a `.ts` file (unconventional — Next 16 expects `export default` in `next.config.ts`); `raw-loader` (a webpack-style loader) wired via `turbopack.rules` with `as: '*.js'` — unverified end-to-end | `next.config.ts` |
| 4 | `presets/index.ts` (the file-based registry) is imported ONLY by the app layouts for debug — `app/(main)/layout.tsx:7` and `app/embed/layout.tsx:5` (both unused imports; the former logs to the server console). `SandEditor`, `SandEditorLoaded`, `SandPreview` and `PresetDropdown` still import `@constants/presets` — the old `presetFiles.ts` pipeline (1 888 lines, `files['react']` old path) | `components/SandEditor.tsx:5`, `components/SandEditorLoaded.tsx:5`, `components/SandPreview.tsx:5`, `components/PresetDropdown.tsx:2`, `app/(main)/layout.tsx:7`, `app/embed/layout.tsx:5` |
| 5 | `constants/presets.ts` keeps an unused `import react from '../presets/react/index'` (line 3); the two registries (`constants/presets.ts` and `presets/index.ts`) duplicate the `Preset` type in different shapes | `constants/presets.ts:3`, `presets/index.ts` |
| 6 | Only 2 of 11 presets converted (`react`, `react-ts`). Still hardcoded in `constants/presets.ts` + `presetFiles.ts`: `styled-components`, `styled-components-ts`, `framer-motion`(-ts), `@react-three`(-ts), `p5.js`, `typescript`, `html-css-js` — need the same file-based conversion, then the old registry (and `presetFiles.ts`) can go | `constants/presets.ts`, `constants/presetFiles.ts` |


**Status (2026-12-02, Steps 2–19):**  — gap 1: DONE (Step 6, `f806579`) — gap 2: DONE
(Step 4, `bcc9ae8`) — gap 3: DONE (Step 2, `2f33ce2`) — gap 4: PARTIAL (layout debug imports
removed, Step 5, `0242904`; `@constants/presets` chain still active — old registry NOT
deleted) — gap 5: NOT done — gap 6: NOT done (2 of 11 presets converted).
Known residual (Step-20 final gate, unchanged from Step 1 baseline): 5 presets errors —
`App.p.tsx` TS2503, `index.p.tsx` TS2307 + TS2345, `react-ts/index.ts` TS1192,
`react/index.ts` TS1192.

### 20.3.2 UI migration (broken / incomplete)

| # | Gap | Where |
|---|-----|-------|
| 7 | Broken import: `SandEditorLoaded.tsx:7` imports `{ Button, Input } from "@heroui/react"` — `@heroui/react` was removed in `4ce749f`. `SandEditor.tsx` already imports from `./ui`; swap this one too | `components/SandEditorLoaded.tsx:7` |
| 8 | Card prop mismatch: `CobbleList` passes `isFooterBlurred={true}` to `<Card>`, which only accepts `children` | `components/CobbleList.tsx:72`, `components/ui/Card.tsx` |
| 9 | UI placeholders: `Card` renders an empty `<div>`; `Chip` is `border-radius: 50%` on the full pill (`.chip` in globals.css — also `background: #008` with `text-align: center; line-height: 0.5rem`); `Button` is bare `color + className` CSS (no component API); `Input` uses debug styles (`darkolivegreen` bg, `.end-content` blue block) | `components/ui/*.tsx`, `app/(main)/globals.css` |
| 10 | `Dropdown` renders a static title ("presets", from `PresetDropdown.tsx:55`) with no selected-preset display — the removed HeroUI dropdown had `{!!selected ? selected : 'Select preset'}` (kept as a commented-out block). `Dropdown_d.tsx` (fuller: outside-click/Escape/generic) is an **unused debug duplicate** with its own bug — renders `{displayText}` for every option instead of the option itself — pick one, delete the other | `components/ui/Dropdown.tsx`, `components/ui/Dropdown_d.tsx`, `components/PresetDropdown.tsx:55` |
| 11 | Two motion libraries: `framer-motion` (`AlertMessage`, `CobbleList`, `ResizablePanel`, `SandEditorLoaded`, `TitleCursor`) vs `motion/react` (`SandEditor`) — both in package.json (`^12.23.24` each). Unify on one | `package.json`, `components/*.tsx` |
| 12 | Tailwind v4/v3 mix: `app/(main)/globals.css` uses v4 `@import 'tailwindcss'` with **no `@config` directive** — the v3-style `tailwind.config.js` (`content`, `screens` xs420/sm540/md768/lg1024, `darkMode: "class"`, `borderRadius` extend) is **silently ignored**. v4 ships its defaults (sm 640 / md 768 / lg 1024) — the project's intent (xs 420 / sm 540 / md 768 / lg 1024) never resolves: `xs:` classes generate nothing, `sm:` applies 640px instead of 540px. Also `darkMode: "class"` has no effect in v4 (needs `@custom-variant`), moot here since the app is hardcoded dark. Invalid CSS `.hero h1`: `rgba(f, f, f, .2)` → `rgba(255,255,255,.2)` | `app/(main)/globals.css`, `tailwind.config.js` |
| 13 | Same dead rules as main (unchanged): `.container` rule dead (target is `id="container"`, not `class="container"`) → `.page-transition` fade instant; `--background-start-rgb`/`--background-end-rgb` dead | `app/(main)/globals.css`, `app/(main)/template.tsx` |
| 14 | HeroUI/NextUI token classNames still present in live markup: `shadow-medium` + `from-primary-100` (dead) in CobbleList, `text-default-500` (dead) in SandEditorLoaded | `components/CobbleList.tsx:76`, `components/SandEditorLoaded.tsx:195` |


**Status (2026-12-02, Steps 2–19):** — gap 7: DONE (Step 7, `003e437`) — gap 8: DONE
(Step 10, `d132867`) — gap 9: DONE (Steps 9–11: `a0f6da0`, `d132867`, `0666f08`) — gap 10:
DONE (Steps 18–19: `e061b67`, `4e0d716`) — gap 11: DONE (Steps 12–17: `46e2f1f`, `d35a5fd`,
`9fa4a66`, `7cbadca`, `cff9c6b`, `02d0b92`) — gap 12: DONE (Step 8, `36a7f2e`; Step 9,
`a0f6da0` for the `.hero h1` / invalid-rgba piece) — gap 13: DONE (Step 9, `a0f6da0`) —
gap 14: DONE (Step 7, `003e437` + Step 10, `d132867`).

### 20.3.3 Embed route + auth wiring

| # | Gap | Where |
|---|-----|-------|
| 15 | `app/embed/layout.tsx:1` imports `./globals.css` — **no such file** (only `app/(main)/globals.css` exists) → build failure. Either copy the file in or import the `(main)` one | `app/embed/layout.tsx:1` |
| 16 | `app/(main)/layout.tsx`: `import reactTs from '../../presets/react-ts'` (unused, L7) + `console.log('here: ', reactTs)` (L10) — leaks the raw preset file strings into server logs, and (as an RSC import) can ship the raw files alongside markup to the client. `app/embed/layout.tsx:5` has the same unused import | `app/(main)/layout.tsx:7-11`, `app/embed/layout.tsx:5` |
| 17 | `proxyy.ts` is **not a Next convention** — Next 16 uses `proxy.ts` (root) or `middleware.ts`. `middleware.ts` was deleted in `253691f` and never renamed back → **no server-side Clerk protection at all** (`isPublicRoute`/`matcher` in `proxyy.ts` never run). The Clerk logic is correct — just needs the rename to `proxy.ts` and verification that `clerkMiddleware` actually engages | `proxyy.ts` |
| 18 | `app/embed/[id]/page.tsx` — no not-found handling: `getCobble(params.id)` → `null` → `JSON.parse(JSON.stringify(null))` → `null` cast to `CobbleServer` → `SandPreview` reads `presets[null.preset]` → crash. Same bug class as `app/(main)/editor/[id]/page.tsx` (L13-17), which is FIXED (`adc9591`, 2026-12-02: early `notFound()` guard before the JSON round-trip/cast) — the embed `[id]` route remains NOT done | `app/embed/[id]/page.tsx:12-25`, `app/(main)/editor/[id]/page.tsx:13-17` |
| 19 | `tsconfig copy.json` — 51-line orphaned duplicate accidentally committed in `c1f44bf` → delete | `tsconfig copy.json` |
| 20 | `app/embed/layout.tsx` renders no `ClerkProvider` / no `Navigation` — presumably intentional for a public embed page; needs owner confirmation | `app/embed/layout.tsx` |
| 21 | `pages/api/` (all 5 routes) and `.env.local` (5 dead vars incl. NEXI typo, §18 row 13) untouched by the branch; the live `addCobble`/`editCobble` routes remain — and with the proxy unwired (gap 17) they are unprotected | `pages/api/` |


**Status (2026-12-02, Steps 2–19):** — gap 15: NOT done (deliberately out of scope — embed
`globals.css` is missing by design; baseline noise, not fixed) — gap 16: DONE (Step 5,
`0242904`) — gap 17: DONE (Step 3, `5948c37`: `proxy.ts` renamed, `proxyy.ts` gone) — gap 18:
(main) editor `[id]` DONE (`adc9591`, 2026-12-02: `notFound()` guard before the JSON round-trip/cast); embed `[id]` NOT done (out of scope) — gap 19: DONE (Step 3, `5948c37`: `tsconfig copy.json` deleted) — gap 20: PENDING
(owner decision — not done) — gap 21: NOT done for the routes/`.env.local` themselves (the
proxy is now wired, so the unprotected-route concern is mitigated, but `pages/api/` and
`.env.local` remain untouched, matching the branch's deliberate scoping).

### 20.3.4 Unverified / not-run

- **No build has been run on the branch** (`bun install` / `next build` / `next dev` —
  status unknown). Step 20 final gate (tsc delta vs baseline **EMPTY**; 5 known presets
  residuals identical) is the only verification — not a build.
- The `raw-loader` Turbopack rule (`as: '*.js'`) on Next 16 / Turbopack is unverified
  end-to-end; `raw-loader` is a webpack-style loader.
- `eslint` 8.48.0 + `eslint-config-next` 16.0.0 (mismatch) — unverified.
- `*.p.*` pattern resolution with `.p.tsx` extensionless-style siblings — unverified
  end-to-end (only tsc + read-time facts).
- `react-jsx`/Next 16 rendering of the two route groups — unverified (no build run).
- `proxy.ts` rename + `clerkMiddleware` activation — renamed (Step 3, `5948c37`) but
  **activation unverified** (no build/dev run).
- Embed route (`app/embed/layout.tsx`) — still broken by design: `./globals.css` import
  missing; never fixed, recorded baseline noise.
- Known baseline noise retained at Step 20 (accepted as-is): `Navigation.tsx:3` — commented-out
  `@heroui/react` import (Step 7 baseline noise, off-limits for edits); 5 presets residuals
  above.

## 20.4 What is NOT done (deliberate scoping + known gaps)

- **Embed route:** `app/embed/layout.tsx` still imports the missing `./globals.css` —
  **deliberately out of scope, broken by design** (baseline noise, noted in Steps 1–20).
  The embed route is untested end-to-end.
- **5 presets TS residuals (known baseline)** — unchanged from Step 1: `presets/react-ts/files/App.p.tsx`
  TS2503 (JSX namespace), `presets/react-ts/files/index.p.tsx` TS2307 + TS2345,
  `presets/react-ts/index.ts` TS1192, `presets/react/index.ts` TS1192.
- `@heroui/react` commented import in `components/Navigation.tsx:3` — Step-7 baseline noise
  (accepted, not a regression; off-limits for edits).
- **Remaining 7 presets** (`styled-components`, `styled-components-ts`, `framer-motion`(-ts),
  `@react-three`(-ts), `p5.js`, `typescript`, `html-css-js`) not converted — file-based registry
  (`presets/index.ts`) still not wired as the single registry; `SandEditor`/`SandEditorLoaded`/
  `SandPreview`/`PresetDropdown` still import `@constants/presets` (the 1 888-line
  `presetFiles.ts` pipeline).
- `constants/presets.ts:3` still contains the unused `import react from '../presets/react/index'`
  (and the two registries duplicate the `Preset` type in different shapes).
- **Not-found wiring** — `(main)/editor/[id]` FIXED (`adc9591`, 2026-12-02); embed `[id]`
  remains NOT done (gap 20.3.3-18).
- `pages/api/` (5 routes) and `.env.local` — untouched by the branch; the live
  `addCobble`/`editCobble` routes remain, now behind the wired `proxy.ts` but not otherwise
  hardened.
- No typed `lib/` docs — RSC pages still cast via JSON round-trip (§18 row 37).
- **No build** — no `next build`/`next dev` has been run; tsc final-gate is the only gate.
- **`.plan/` move (Step 22, optional) — NOT started** — owner has not confirmed it;
  bridge docs remain at the repo root.
- **Manual visual checklist — PENDING, owner-only** (see §20.6; not automated).

## 20.5 Suggested order to continue → final status

Status per phase (Steps 2–20, verified 2026-12-02):

1. **Fix imports/declarations — DONE** (Steps 2–7): `next.config.ts` typed `export default`
   (`2f33ce2`); `proxy.ts` rename + `tsconfig copy.json` deleted (`5948c37`); `Globals.d.ts`
   `*.p.jsx`/`*.p.tsx` + `presets/**` tsconfig exclude (`bcc9ae8`); layout debug imports
   removed (`0242904`); extensionless `.p` imports fixed (`f806579`); `SandEditorLoaded`
   `@heroui/react` import removed (`003e437`).
2. **Wire `presets/index.ts` as the single registry — NOT done** (partial): the layout debug
   imports are gone, but SandEditor/SandEditorLoaded/SandPreview/PresetDropdown still import
   `@constants/presets`; remaining 7 preset conversions not started (out of scope — do not
   start without owner confirmation). `constants/presets.ts` still carries the unused `react`
   import; `constants/presetFiles.ts` remains in place.
3. **Unify UI components — DONE** (Steps 8–11, 18–19): Tailwind v4-native (config deleted,
   `@theme` screens + `@custom-variant dark`, `36a7f2e`); dead rules removed + page transition
   revived + `.hero h1` fixed + `.chip`/`.input` styled (`a0f6da0`); Card/CobbleList,
   Button/Chip/Input, Dropdown/PresetDropdown all simplified and wired
   (`d132867`/`0666f08`/`e061b67`/`4e0d716`); `framer-motion` dropped, all components on
   `motion/react` (`46e2f1f`…`02d0b92`).
4. **Embed fixes — PARTIAL**: proxy rename DONE (`5948c37`); `globals.css` import NOT
   fixed (out of scope, broken by design); not-found wiring — `(main)/editor/[id]` DONE
   (`adc9591`), embed `[id]` NOT done; embed
   Clerk/auth decision pending owner (§20.3.3-20).
5. **Build + verify — NOT done**: no `next build`/`next dev` run; final gate is
   `tsc --noEmit` delta-empty (Step 20). Only then, if the owner wants it, the remaining
   preset conversion.

Owner notes — updated:
- (a) Whether the embed is meant to be fully public/unauthenticated — **PENDING, owner**
  (unchanged; dashboard access model remains single-user per .plan/CONTEXT.md).
- (b) Tailwind v4 config — **RESOLVED (Step 8, 2026-12-02)**: v4-native adopted
  (`@theme` screens xs 420 / sm 540 / md 768 / lg 1024, `@custom-variant dark`);
  `tailwind.config.js` deleted; no `@config` escape hatch needed.
- (c) `components/ui` placeholder bits — **RESOLVED (Steps 9–11, 18–19)**: `Button`/`Chip`/
  `Card`/`Input`/`Dropdown` are real components; `.dropdown` styles in `globals.css`;
  `.chip` is a small pill; `.input` is a flat flex slot. Visual polish remains for the owner
  (see §20.6).
- (d) Manual visual checklist — **PENDING, owner only** (§20.6).
- (e) Step 22 (`.plan/` move) — **optional, NOT started**; owner hasn't confirmed.

## 20.6 Manual visual checklist — owner only, PENDING

**NOT automated.** These items are owner-runnable (in `next dev`) and are recorded here as
PENDING — nothing is claimed done for them (Step 21, 2026-12-02). The owner must run and
record each themselves.

- [ ] page transition actually animates on nav click (Home→Editor→Collection; `#container`
      fades/blurs over 250 ms, then routes)
- [ ] dropdown opens/closes (trigger + options list); Escape + outside-click close
- [ ] selected preset name shows in the trigger (editor page)
- [ ] cairn grid renders 1→2→3→4 columns + hover/border states
- [ ] editor page loads with the simplified Button/Input styles
- [ ] `button:disabled` + `:focus-visible` visible
- [ ] `.chip` pill renders
- [ ] dark theme intact throughout

