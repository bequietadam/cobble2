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
