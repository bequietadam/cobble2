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
