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
