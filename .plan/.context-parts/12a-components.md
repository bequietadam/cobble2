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
