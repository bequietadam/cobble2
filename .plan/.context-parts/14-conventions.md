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
