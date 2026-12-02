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

The task brief and `PLAN.md` (Subagent notes, step 2) both say "**13** active presets", but the verified code contains **11 active** entries plus **3 commented-out** entries (`next`, `next-ts`, `html-css`) = 14 total. The brief's own key list enumerates exactly 11 names, matching the file. **Active count: 11.**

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

**13 keys in the export map** (11 active presets + `next` + `next-ts`). PLAN.md's "14 keys" is off by one: the 14th candidate is `filesHtmlCssJs00` (lines 1849–1869), a fully **commented-out** 3-file variant (`/index.html`, `/styles.css`, `/script.js`) that is not exported.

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
