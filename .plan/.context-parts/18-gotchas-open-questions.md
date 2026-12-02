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
