# PLAN: Sandpack configuration — feasibility & change-size

Scope: `cobble2/` (Next.js + `@codesandbox/sandpack-react` ^2.0.22). Owner question: the app passes both `template` and `files` to Sandpack — it selects the Sandpack preset (template) for the server/webpack config and passes custom files for its own content. Is there a better way (modifying the server and compiler's configuration)? How much change?

This is a feasibility + change-size plan, not an implementation plan. It does not modify any file.

## 1. Feasibility

**Short answer.** Sandpack v2 gives you two complementary config surfaces on `SandpackProvider`: the `template` preset (its files / environment / dependencies) and `customSetup` (a merge of `dependencies`, `devDependencies`, `entry`, `environment`, `npmRegistries`, `exportOptions`). It does **not** support arbitrary custom webpack/babel/compiler configuration. There is no `webpack`, `babel`, `plugins`, `mode`, or `config` passthrough anywhere in the public API.

### What Sandpack supports (verified in installed package)

Public types — `node_modules/@codesandbox/sandpack-react/dist/types.d.ts`:

- `SandpackProps` (line 15): `files?: SandpackFiles` (line 18), `template?: SandpackPredefinedTemplate` (line 36), `customSetup?: SandpackSetup` (line 39-50), `theme` (line 52), `options?: SandpackOptions` (line 62), `teamId?` (line 66).
- `files` doc (lines 17-25): **"Files passed in through the files prop override those in the template structure."** — i.e. `files` overrides template files **at the same virtual path**; files added to the `files` prop that are not in the template are simply added; it does not replace the whole template.
- `customSetup?: SandpackSetup` (lines 149-216): `dependencies?` (line 164), `devDependencies?` (line 177), `entry?` (line 185), `environment?` (line 193), `npmRegistries?` (line 208), `exportOptions?` (line 209). The `environment` doc (lines 186-192) states: **"Each sandbox has its own bundler attached to them which are configured to support a specific framework and emulate their official CLI tools. They are not one-to-one implementations and thus do not support advanced configuration like custom webpack configurations or ejecting. However, they are designed to mirror the default behavior of the framework"** — i.e. no custom webpack/babel config is supported; that is the documented line this report cites.
- `SandpackOptions` (lines 66-148): `visibleFiles?: string[]` (line 71), `activeFile?: string` (line 76), `readOnly?` (line 99), `layout?` (line 105), `initMode?` / `autorun?` / `autoReload?` / `recompileMode?` (lines 112-131), `bundlerURL?: string` (line 140), `skipEval?: boolean` (line 142), `fileResolver?: FileResolver` (line 143), `externalResources?: string[]` (line 144), `id?`, `logLevel?`, `startRoute?`.
- `SandboxEnvironment` (line 228): `"angular-cli" | "create-react-app" | "create-react-app-typescript" | "svelte" | "parcel" | "vue-cli" | "static" | "solid" | "node"`.

Merge behavior (verified in `dist/index.js`, `combineTemplateFilesToSetup`, lines ~1490-1536):

- Files: `__assign(__assign({}, baseTemplate.files), files)` (line ~1522) — **shallow merge; same-path `files` prop entries replace template entries**; new paths are appended.
- Dependencies: `__assign(__assign({}, baseTemplate.dependencies), customSetup?.dependencies)` (line ~1527) — custom wins per package. Same pattern for `devDependencies` (line ~1528). Note the template's **`main` / `environment` / `entry` are also merged, but only `entry` from `customSetup` is used (normalized); `main` always comes from the template** (line ~1530).
- Environment: `customSetup?.environment || baseTemplate.environment` (lines 1532-1534) — `customSetup.environment` overrides the template's environment.
- `entry`: `sandpackClient.normalizePath(customSetup?.entry)` (line ~1531) — replaces the template's implicit entry; `main` stays the template's.
- `getSandpackStateFromProps` (line ~1384) also computes `visibleFiles` from any `active`/`hidden` flags on the input files, and `addPackageJSONIfNeeded` (line ~1455) injects `dependencies` / `devDependencies` into the package.json written to the sandbox.

Template registry (`SANDBOX_TEMPLATES`, `dist/index.js` lines 1360-1382): `static`, `angular`, `react`, `react-ts`, `solid`, `svelte`, `test-ts`, `vanilla-ts`, `vanilla`, `vue`, `vue-ts`, `node`, `nextjs`, `vite`, `vite-react`, `vite-react-ts`, `vite-preact`, `vite-preact-ts`, `vite-vue`, `vite-vue-ts`, `vite-svelte`, `vite-svelte-ts`, `astro`. Per-template environment (`dist/index.js`):

- `react` / `react-ts` — `environment: "create-react-app"` (lines 1110 / 1138). Template default `package.json` deps: react ^19.0.0, react-dom ^19.0.0, react-scripts ^5.0.0 (react) / ^4.0.0 (react-ts).
- `solid` — `"solid"` (line 1157); `svelte` — `"svelte"` (line 1176); `vanilla` — `"parcel"` (line 1215); `vanilla-ts` — `"parcel"` (line 1235); `static` — `"static"` (line 1357); `vue` / `vue-ts` — `"vue-cli"` (lines 1272 / 1344); `angular` — `"angular-cli"` (line 1089); `node` — `"node"` (line 608); `nextjs` — `"node"` (line 591); `astro` — `"node"` (line 561); all `vite*` — `"node"` (lines 608/630/660/726/757/825/859/933/970 etc.).

**What is NOT supported:** custom webpack config, custom babel config, arbitrary bundler plugins, ejecting to a custom app pipeline. Verified: no such fields exist in `SandpackSetup` or `SandpackOptions`; the `environment` doc explicitly disclaims them (quoted above). The only escape hatches are: (a) `bundlerURL` (a custom bundling/preview service URL — not a local webpack config), (b) `customSetup` for dependencies/entry/environment/npmRegistries/exportOptions, (c) choice of template preset, (d) `files` overrides. Note `bundlerURL` is an *external service endpoint* (for self-hosting the bundler), not a way to configure a local bundler — this does not make webpack config available locally either.

### The `files` prop vs the template

`files` is the content/override layer. It does **not** replace the template's server/compiler configuration — that is what `template` + `customSetup.environment` control. Overrides are shallow and same-path (dist/index.js line ~1522). Overrides to `package.json` in `files` are real file-content overrides: Sandpack will still honor the `dependencies` that live in the template (which are **merged** with `customSetup.dependencies` per line ~1527), and the package.json `main` is not re-derived from the `files` override. In practice, the template default app skeleton (e.g. `/App.js`, `/index.js`, `/public/index.html`, `/styles.css`) is fully overridden by the repo's `presetFiles.ts`, so `files` carries essentially all of the app content; the template contributes the server/webpack config (`environment`) and the `react`/`react-dom` version defaults, which the app's own `package.json` strings supersede by name (the app declares react ^18.0.0, not ^19.0.0).

## 2. Current wiring map

Per surface (verified in this repo):

### (a) Editor — `components/SandEditor.tsx`
- Lines 311-337 (`SandpackProvider`): `template={presets[preset].template}`, `files={presets[preset].files as SandpackFiles}`, `theme={nightOwl}`, `options={{ externalResources: presets[preset].externalResources }}`. `customSetup` is **commented out** (lines 319-321) — so `dependencies` (always `{}` per `presets.ts`) is never passed. New cobbles initialize from the preset's baked starter files; `preset` is local state (`useState<Preset>('react')`, line 307).
- Save flow: `saveCobble` (lines 57-84) POSTs `{ title, preset, files, activeFile, resizeValue }` to `/api/addCobble`.
- `SandLayout` (line 38) renders `SandpackLayout` + `SandpackPreview`; file explorer + code editor (lines 280-310).

### (b) Saved-cobble editor — `components/SandEditorLoaded.tsx`
- Lines 322-348 (`SandpackProvider`): `template={presets[cobble.preset].template}`, `files={cobble.files}`, `theme={nightOwl}`, `options={{ externalResources: presets[cobble.preset].externalResources }}`. `customSetup` is **commented out** (lines 329-331). Files come from the saved MongoDB document, NOT from presets — so switching presets changes the template but the content stays the saved one (only `externalResources` + template change).
- Save flow: `saveCobble` (lines 88-124) POSTs to `/api/editCobble?id={cobble._id}` with `{ title, preset, files, activeFile, resizeValue }`.
- `Cobble`/`CobbleServer` types (lines 26-35): `{ title, preset, files, activeFile?, resizeValue, _id }`.

### (c) Gallery preview (non-embed) — `components/SandPreview.tsx`
- Lines 43-71 (default export's non-embed branch): `SandpackProvider` with `customSetup={{ dependencies: preset.dependencies }}` (always `{}`), `files={cobble.files as SandpackFiles}`, `theme="dark"` (note: string, not `nightOwl`), `template={preset.template}`, `options={{ externalResources: preset.externalResources }}`.
- Used by `components/CobbleList.tsx:147-150` for one live read-only preview per cobble card (`disabled={true}` — declared but never read inside the component; embed branch is not passed from CobbleList today).
- `preset = presets[cobble.preset] ?? presets.react` (line 12) — the only guarded lookup among the 4 sites; the editor/saved-editor surfaces do unguarded `presets[...]` lookups.

### (d) Embed preview — `components/SandPreview.tsx` embed branch
- Lines 15-41: same provider pattern, wrapped in a `h-full w-full` div; `SandpackLayout` contains `SandpackPreview showRefreshButton={true} showOpenInCodeSandbox={false} showRestartButton={false}`. Non-embed branch renders `SandpackPreview showRefreshButton={false} showOpenInCodeSandbox={false}`.

### (e) `constants/presets.ts` — what each preset declares
- 11 active presets (`react`, `react-ts`, `styled-components`, `styled-components-ts`, `framer-motion`, `framer-motion-ts`, `@react-three`, `@react-three-ts`, `p5.js`, `typescript`, `html-css-js`). 3 commented out (`next`, `next-ts`, `html-css`) — `next`/`next-ts` keys exist in `presetFiles.ts` but have **no** active entry.
- Every preset declares `template`, `dependencies: {}` (always empty), `externalResources` (1 CDN URL for the 8 react-family presets: `https://cdn.tailwindcss.com`; jQuery 3.7.1 for `html-css-js`; `[]` for `p5.js` and `typescript`), `files` (from `presetFiles.ts`).
- **Dependencies are never declared in `presets.ts`** — all packages are baked into each preset's literal `/package.json` content string inside `presetFiles.ts` (e.g. `filesReact` lines 28-30: react ^18.0.0, react-dom ^18.0.0, react-scripts ^5.0.0; `filesTypescript` lines 1550-1557: typescript ^4.0.0 in devDependencies; `filesHTMLJs`/`filesP5` declare `{}` and inject p5.js/jQuery via `<script>` CDN tags in the HTML instead).
- `files` shape: path-keyed record `{ [path]: { code: string [, flags] } }`; one live flag usage is `active: true` on `filesP5/sketch.js` (line ~1480); `visible`/`readonly` appear only as comments.
- Template-to-environment mapping today: `react*` family → `"react"`/`"react-ts"` (environment `create-react-app`); `p5.js` → `"static"`; `typescript` → `"vanilla-ts"` (environment `parcel`); `html-css-js` → `"vanilla"` (environment `parcel`).
- `presetFiles.ts` also contains 3 fully-commented-out variants (`filesNext`, `filesNextTs00`, `filesHtmlCssJs00`, `react-three00`) and 1 active `next`/`next-ts` export that is not wired into `presets.ts`.

### Save/data flow summary
- New-cobble editor: `files = presets[preset].files` (starter bundle) → `SandpackProvider` renders; user edits live; on save, POSTed to `/api/addCobble` with `{ title, preset, files, activeFile, resizeValue }`.
- Saved-cobble editor: `files = cobble.files` (saved bundle); `template`/`externalResources` from `presets[cobble.preset]`; on save, POSTed to `/api/editCobble?id=...`.
- Gallery: `files = cobble.files` (saved); `template`/`dependencies`/`externalResources` from `presets[cobble.preset]`; read-only.

## 3. Change-size estimate

For each viable option, the files touched, approx lines, and risk. Sizes assume the existing structure is kept (a single `presets.ts` table mapping preset key → config, plus per-preset file bundles).

### (a) Wire `customSetup.dependencies`/`.entry`/`.environment` where the current template+files approach is wrong

**Where it is wrong today:** the react-family presets declare `dependencies: {}` in `presets.ts` but bake `react-scripts ^5.0.0` + react/react-dom ^18.0.0 (and any library like framer-motion / styled-components / @react-three / three) into `/package.json` strings inside `presetFiles.ts`. The react-ts presets bypass Sandpack's own default react-ts entry in favor of hand-built `/index.tsx` + `/App.tsx` strings. This means:
- version bumps require editing the baked JSON strings (one file per preset, ~60-100 lines of boilerplate per bundle);
- the template default `react ^19.0.0` package.json is silently overridden by the `files` prop's same-path override, and Sandpack still honors the template's implicit dependencies merged with any `customSetup.dependencies` — so the `/package.json` string override and the merge semantics can disagree.

**What this would touch:**
- `constants/presets.ts` — fill in `dependencies` (and where needed `devDependencies`, `entry`, `environment`) per preset; ~11 entries × 5-10 lines ≈ **60-100 lines**.
- `constants/presetFiles.ts` — strip the `/package.json` code strings (or leave a minimal one and let Sandpack generate it): ~11 presets × ~15-30 lines ≈ **150-250 lines removed**; keep any flags (`active: true`) and non-package.json files untouched.
- `components/SandEditor.tsx`, `components/SandEditorLoaded.tsx` — pass `customSetup={{ dependencies: presets[preset].dependencies, entry: ..., environment: ... }}` in the `SandpackProvider`: ~5-10 lines each.
- `components/SandPreview.tsx` — `customSetup` already exists (embed + non-embed branches); extend it with `entry`/`environment` as needed: ~2-4 lines × 2 branches.
- Risk: **low-to-medium**. The main subtlety is that removing the `/package.json` string changes what Sandpack writes into the sandbox — Sandpack regenerates package.json from `template` + `customSetup.dependencies` + `files` (with the template's `main`/`environment`). Need to verify that the regenerated dependency set (react ^19 default) is compatible with the app's react ^18 code — either keep the template default or explicitly pin `react`/`react-dom` in `customSetup.dependencies`. `p5.js` and `html-css-js` do NOT use react at all; `static`/`vanilla`/`vanilla-ts` templates' own `/package.json` (`dependencies: {}` / `devDependencies: { typescript }`) are fine to leave as-is.

### (b) Move preset metadata out of baked package.json strings into `customSetup`

This is the cleaner version of (a): presets become **metadata-only** — no per-preset `/package.json` code string at all.
- `constants/presetFiles.ts` — delete `/package.json` from all 11 active presets (~140 lines of package.json code strings across the file) + delete the 3 commented-out bundles (~250 lines) + delete the active `next`/`next-ts` export entries (~big, ~900 lines) that are not used. Net: **~1200 lines removed**; the remaining ~4 active-bundle patterns (react/react-ts/vanilla/static/vanilla-ts) become `{ /App.js, /index.js, /public/index.html, /styles.css, ... }` per preset.
- `constants/presets.ts` — rename `dependencies: {}` → typed map; add a `entry` line where the entry-path doesn't match the template (e.g. react-ts uses `/index.tsx` as entry but the react-ts template uses `/App.tsx` as `main` — see Sandpack's react-ts template `main: "/App.tsx"` at dist/index.js line 1144; the app's `/package.json` says `main: "/index.tsx"`; the merge logic uses `entry` from `customSetup` (defaulting to template `main` via `projectSetup.main`) — so an explicit `entry` is needed if the app wants `/index.tsx` to be the entry).
- Net call: **~60-100 lines in presets.ts, ~150-350 lines of package.json strings removed from presetFiles.ts**; no new files.
- Risk: **medium** — net file count drops but the change is large; the react-family `/public/index.html` override and `/styles.css` must be re-verified. The react template's default `main: "/App.js"` (dist/index.js line 1114-1115) and react-ts `main: "/App.tsx"` (line 1144) are different from the app's intended entry (`/index.js` / `/index.tsx`), so `customSetup.entry` is required. The app's react-ts preset also references `/public/index.html` with `<div id="root">` — the template's default index.html does the same, so it's safe to leave `/public/index.html` overrides as-is or remove them.

### (c) Re-map template choices

Today the react-family uses `"react"`/`"react-ts"` (environment `create-react-app`). The 2025-era Sandpack templates (`vite-react`, `vite-react-ts`, etc., environment `node`) are available and would match modern expectations, but they are **new template families** that have different file paths (`/index.html` instead of `/public/index.html`, `App.jsx`/`index.jsx` instead of `App.js`/`index.js` for vite-react) — so re-mapping is effectively a re-authoring of every bundle, not a one-line change.
- Files touched: `constants/presets.ts` (~11 template strings updated, ~5 lines); `constants/presetFiles.ts` (all react-family bundles re-keyed — `.js`→`.jsx`, `/public/index.html` → `/index.html`, entry `/index.js`→`/index.jsx`, package.json shape — ~1000 lines churn across files); `components/SandEditor.tsx` / `SandEditorLoaded.tsx` / `SandPreview.tsx` (no code changes, only the `template` lookup). Net: **~1200 lines changed, 3 files touched**.
- Alternatively, keep template `"react"`/`"react-ts"` and only re-map where the current mapping is *wrong*: e.g. `p5.js` → `"static"` is correct (p5 runs in static); `typescript` → `"vanilla-ts"` is correct (parcel); `html-css-js` → `"vanilla"` is correct. So a "re-map where wrong" is ~0 lines — none of the 11 active mappings are wrong in a functional sense; they only look unusual because the react-family is mismatched with the vite-era default expectations, not because it is broken.
- Risk: **high for vite migration, none for "where wrong"** (which is essentially a no-op). Not recommended in general; only worth doing if the owner wants the react-family to stop using `react-scripts` (which is stale).

### (d) Eject to a fully custom bundler pipeline (custom webpack/babel)

**Not practical.** Sandpack does not support custom webpack config (quoted above). The realistic alternatives:
- **Use `bundlerURL`** (a custom bundler service) — the only "customize server" hook. That means standing up your own bundling backend (e.g. a self-hosted CodeSandbox-style service) or adopting an external service; it is a new infrastructure dependency and is **outside Sandpack's documented model** for local-dev use. No in-repo webpack config is possible.
- **Fork / eject Sandpack into this repo** — copy the `combineTemplateFilesToSetup` + `utils` logic and replace the `bundler` with a custom one. This is **hundreds of lines** (the `chunk-app.js` + `index.js` bundling target is ~4000 lines in the published package, of which only a small subset is the "server/config" logic), with **no upstream support**, and would replace the `template`+`files` approach entirely.
- Effort: 2-4 weeks of focused work, ~500-1500 LOC, new `@bundlerURL` dependency / new service, plus losing the single-dependency Sandpack abstraction.
- Risk: **very high** (maintenance, API drift, no docs). Not recommended.

## 4. Recommendation

**Recommended approach: (b) metadata-out-of-files + (a) wire customSetup where wrong** — i.e. keep the current template+`files` model (`template="react"`/`"react-ts"` for the react family, `"static"` for p5.js, `"vanilla-ts"` for typescript, `"vanilla"` for html-css-js), but:

1. Strip `/package.json` code strings from all 11 active presets (and delete the three commented-out bundles plus the unused `next`/`next-ts` exports).
2. Replace `dependencies: {}` with the actual dependency map (react, react-dom, react-scripts, framer-motion, styled-components, @react-three/*, three, etc.) in `presets.ts`; add `entry` and `environment` where the entry path differs from the template `main`.
3. Pass `customSetup={{ dependencies, entry, environment }}` in the 4 SandpackProvider sites (and the 2 embed/non-embed branches in SandPreview.tsx).
4. Keep `files` (and the `active: true` flag on `p5.js/sketch.js`) as the content/override layer.

**Deferred / out of scope:** vite-family migration, custom bundler, `bundlerURL` self-hosting.

## 5. PLAN — 6 steps (sized for small local models, ≤1-2 files per step)

> Note: this plan file is a feasibility + change-size document, not an executable implementation script. The 6 steps below are sized small enough to be carried out by a small local model; each step is one logical unit touching at most 1-2 files.

**Goal:** Migrate preset metadata out of baked `/package.json` strings into `customSetup` + per-app `files`, with no regressions to save/gallery preview.

**Reads:** `constants/presets.ts`, `constants/presetFiles.ts`, `components/SandEditor.tsx`, `components/SandEditorLoaded.tsx`, `components/SandPreview.tsx`.

**Writes:** `constants/presets.ts`, `constants/presetFiles.ts`, `components/SandEditor.tsx`, `components/SandEditorLoaded.tsx`, `components/SandPreview.tsx`.

### Step 1 — Merge package.json metadata into presets.ts
- **Goal:** Replace the `{}` `dependencies` fields in `presets.ts` with the actual dependency maps (and `devDependencies` where needed).
- **Reads:** `constants/presets.ts`, `constants/presetFiles.ts` (only the `/package.json` code strings per preset).
- **Writes:** `constants/presets.ts`.
- **Acceptance:** `presets.ts` exports 11 active presets each with non-empty `dependencies` (and `devDependencies` for the `-ts` react-family presets). No `/package.json` code string remains in `presetFiles.ts` from this step (the file is only read, not edited yet).
- **Status:** DONE
- **Summary:** All 11 active presets in presets.ts now carry real dependency maps (react ^18.0.0 / react-dom ^18.0.0 pinned, react-scripts as declared, styled-components/framer-motion/@react-three/*/three/react-postprocessing as declared); -ts react-family presets plus typescript carry devDependencies (@types/react, @types/react-dom, typescript ^4.0.0) exactly as declared; p5.js and html-css-js dependencies left as {}. tsc --noEmit shows only the 5 known pre-existing residuals. Commit 33c76cd.

### Step 2 — Strip `/package.json` from all active preset bundles
- **Goal:** Remove the `/package.json` code string keys from all 11 active bundles in `constants/presetFiles.ts` (and leave `active: true` / other flags untouched). Keep `/index.html`, `/styles.css`, `/App.js`/`/index.js` etc. as-is.
- **Reads:** `constants/presetFiles.ts`.
- **Writes:** `constants/presetFiles.ts`.
- **Acceptance:** `presetFiles.ts` no longer contains `"/package.json"` for any of the 11 active presets; active bundles are still syntactically valid JS (run a parse / `tsc --noEmit` on the file, or at least a balanced-brace check).
- **Status:** DONE
- **Summary:** Removed the `/package.json` code-string block from all 11 active bundles (filesReact, filesReactTs, filesStyledComponents{,Ts}, filesFramerMotion{,Ts}, filesReactThree{,Ts}, filesP5, filesTypescript, filesHtmlCssJs); next/next-ts and commented-out variants untouched; `active: true` on filesP5/sketch.js preserved. tsc --noEmit shows only the 5 known pre-existing residuals. Commit 154ee41.

### Step 3 — Wire `customSetup.dependencies`/`entry`/`environment` in SandEditor.tsx and SandEditorLoaded.tsx
- **Goal:** Pass `customSetup={{ dependencies: presets[preset].dependencies, entry: presets[preset].entry }}` (and `environment` where needed) to the two editor provider blocks.
- **Reads:** `components/SandEditor.tsx`, `components/SandEditorLoaded.tsx`, `constants/presets.ts`.
- **Writes:** `components/SandEditor.tsx`, `components/SandEditorLoaded.tsx`.
- **Acceptance:** Each provider block contains one `customSetup={{ ... }}` with `dependencies` (and `entry` where the preset specifies it). `presets[preset].dependencies` is typed, not `{}`.
- **Status:** DONE
- **Summary:** Replaced the commented-out `customSetup` placeholder in both editor provider blocks with a live `customSetup={{ dependencies: ..., devDependencies: ... }}` (SandEditor: `presets[preset]`, SandEditorLoaded: `presets[cobble.preset]`); `entry`/`environment` intentionally omitted (no `entry` field exists yet — Step 5). tsc --noEmit shows only the 5 known pre-existing residuals. Commit a1484fe.

### Step 4 — Wire `customSetup` in SandPreview.tsx (both branches)
- **Goal:** Extend `customSetup` in both the embed and non-embed branches of `SandPreview.tsx` to carry `dependencies` (and `entry` where specified), matching the editors.
- **Reads:** `components/SandPreview.tsx`, `constants/presets.ts`.
- **Writes:** `components/SandPreview.tsx`.
- **Acceptance:** Both branches pass `customSetup={{ dependencies: preset.dependencies, entry: preset.entry }}` (guarded by the existing `presets[cobble.preset] ?? presets.react` lookup); no new imports needed.
- **Status:** DONE
- **Summary:** Both branches in SandPreview.tsx now pass `customSetup={{ dependencies: preset.dependencies, devDependencies: preset.devDependencies }}` (identical; embed inside the `h-full w-full` wrapper, non-embed inside `<> <SandpackProvider ...>`). No entry/environment (no preset has `entry` yet — Step 5). tsc --noEmit shows only the 5 known pre-existing residuals. Commit f97c7c2.

### Step 5 — Verify react-family entry path vs template `main` (react-ts entry wiring)
- **Goal:** Confirm `entry` from `customSetup` overrides the template `main` (`/App.js` for react, `/App.tsx` for react-ts) so the app's intended `/index.js` / `/index.tsx` entry is used, or set `entry` explicitly per react-family preset.
- **Reads:** `constants/presets.ts`, `constants/presetFiles.ts`, and the react-ts bundle (`/index.tsx` / `/App.tsx` paths).
- **Writes:** `constants/presets.ts` (only the `entry` field — 11 entries).
- **Acceptance:** Every react-family preset has an explicit `entry` (e.g. `"/index.tsx"`) or the template's `main` is a verified no-op; the react-ts preset does not silently fall back to the template's `/App.tsx`.
- **Status:** DONE
- **Summary:** All 8 react-family presets now carry explicit `entry` (`/index.js` for react / styled-components / framer-motion / @react-three; `/index.tsx` for their -ts variants) matching each bundle's actual entry path; `entry?: string` added to the Presets type. tsc --noEmit shows only the 5 known pre-existing residuals. Commit 1a73cf4.

### Step 6 — Sanity run (manual, no build)
- **Goal:** Verify that the editor + gallery + saved-editor surfaces render with the new `customSetup` wiring; no build is run.
- **Reads:** All five files (`presets.ts`, `presetFiles.ts`, `SandEditor.tsx`, `SandEditorLoaded.tsx`, `SandPreview.tsx`) — read-only.
- **Writes:** none (no code changes).
- **Acceptance:** A local browser session can open `/` (new cobble), `/cairn` (gallery preview), and `/editor/[id]` (loaded cobble) without a console error on mount; `/cairn` shows ~20 live read-only previews without repeated re-mounts.
- **Status:** DONE
- **Summary:** Owner-verified 2026-12-04 (save/edit/open/delete/gallery/embed/preset-change — see HANDOFF-sandpack.md owner-verification note). Unblocks Step 7.

### Step 7 — Replace `template` with explicit `customSetup.environment`
- **Goal:** Replace the `template` attribute for environment in all 11 active presets. In `constants/presets.ts`: comment out the `template:` line in each of the 11 active presets (kept as comments, not deleted), keep `template?: SandpackPredefinedTemplate` in the Presets type (optional, kept for reference) with the `SandpackPredefinedTemplate` import retained; add explicit `environment` per preset — react-family presets (react, styled-components, framer-motion, @react-three) → `"create-react-app"`; the four -ts presets (react-ts, styled-components-ts, framer-motion-ts, @react-three-ts) → `"create-react-app-typescript"` (user-decided 2026-12-05, unverified); `p5.js` → `"static"`; `typescript` → `"parcel"`; `html-css-js` → `"parcel"`. Add explicit `entry` to the three previously no-entry presets so generated package.json doesn't throw: `"p5.js"` → `"/index.html"` (same as the static template's main), `"typescript"` → `"/index.ts"` (same as the vanilla-ts template's main), `"html-css-js"` → `"/index.js"` (same as the vanilla template's main). In `constants/presetFiles.ts`: add `active: true` to the `"/index.ts"` file in `filesTypescript` and the `"/index.js"` file in `filesHtmlCssJs` (the p5.js bundle already sets `active: true` on sketch.js) so the active-file tab stays on the main file (no template no longer provides a `main`; otherwise the active file would fall back to the first file in the bundle — /index.html). In the 4 provider sites (components/SandEditor.tsx ~line 323, components/SandEditorLoaded.tsx ~line 333, components/SandPreview.tsx ~lines 27 and ~63): remove the `template={preset.template}` / `template={presets[...].template}` attribute and add `environment` to the existing customSetup block (SandEditor: `presets[preset].environment`; SandEditorLoaded: `presets[cobble.preset].environment`; SandPreview: both branches, `preset.environment`).
- **Reads:** `constants/presets.ts`, `constants/presetFiles.ts` (only the active bundles filesTypescript/filesHtmlCssJs and the final export map), `components/SandEditor.tsx`, `components/SandEditorLoaded.tsx`, `components/SandPreview.tsx`.
- **Writes:** `constants/presets.ts`, `constants/presetFiles.ts`, `components/SandEditor.tsx`, `components/SandEditorLoaded.tsx`, `components/SandPreview.tsx`.
- **Acceptance:** `npx tsc --noEmit` in cobble2 shows ONLY the 5 known pre-existing residuals (App.p.tsx TS2503, index.p.tsx TS2307 + TS2345, 2× TS1192 in presets/{react,react-ts}/index.ts) — no new errors. `grep -n "template" components/` returns nothing; `grep -n "template" constants/presets.ts` returns only commented-out lines (the commented-out next/next-ts entries and the newly commented template lines). Every active preset has explicit `environment`; p5.js/typescript/html-css-js each have explicit `entry`; filesTypescript `"/index.ts"` and filesHtmlCssJs `"/index.js"` each carry `active: true`. Commit with git: message `"step 7: replace template with explicit customSetup.environment"` (per-step commits, as steps 1–5 did), then mark Status: DONE and fill in Summary (≤3 lines).
- **Status:** DONE
- **Summary:** All 11 active presets have explicit `environment` (react family → `"create-react-app"`; four -ts presets → `"create-react-app-typescript"`, user-decided 2026-12-05, unverified; p5.js → `"static"`; typescript → `"parcel"`; html-css-js → `"parcel"`). `template:` lines commented out in presets.ts (kept as comments; `template?: SandpackPredefinedTemplate` kept in the Presets type + import); explicit `entry` added to p5.js (`/index.html`), typescript (`/index.ts`), html-css-js (`/index.js`); `active: true` added to filesTypescript `/index.ts` and filesHtmlCssJs `/index.js`; `template=` attribute removed from the 4 provider sites with `environment` added to each customSetup block. tsc shows only the 5 known pre-existing residuals. Commit 6f83b1e.

## Cross-step notes

- Sandpack merges `files` shallowly and same-path; `dependencies`/`devDependencies` merge over template defaults with custom winning; `environment` from `customSetup` overrides the template's; `main` never comes from `customSetup` (always the template's); `entry` is normalized but must be passed explicitly if different from the template's `main` (no template → no main at all, so `entry` must be passed explicitly for all presets).
- The app's react-ts preset uses `/index.tsx` (entry) and `/public/index.html` as HTML entry; the react-ts template's own main is `/App.tsx` — an explicit `entry` is required.
- `p5.js` → `static` (HTML-only); `typescript` → `vanilla-ts` (parcel); `html-css-js` → `vanilla` (parcel) — under the template-based scheme pre-Step-7; post-Step-7 these are driven by explicit `customSetup.environment` (`"static"` / `"parcel"` / `"parcel"`) and explicit `entry` (`/index.html` / `/index.ts` / `/index.js`).
- Post-Step-7 current state: the `template` field is commented out in `constants/presets.ts` (entries + the Presets type, kept for reference — not deleted); the template attribute is removed from the 4 provider sites; environment comes from `customSetup.environment` per preset (react family → `"create-react-app"`; the four -ts presets → `"create-react-app-typescript"`, user-decided 2026-12-05, unverified; p5.js → `"static"`; typescript → `"parcel"`; html-css-js → `"parcel"`). No template means no template `main`/`entry` — `entry` is explicit for all 11 presets, and the active-file tab relies on the `active: true` flag (filesTypescript `/index.ts` + filesHtmlCssJs `/index.js` newly flagged; filesP5 sketch.js already flagged).
- `next` and `next-ts` presets exist in `presetFiles.ts` but are not wired into `presets.ts` (commented out); do not resurrect them in this plan.

## 6. Assumptions

- The app currently accepts template-default react (^19.0.0) versions if we do not explicitly pin `react`/`react-dom` in `customSetup.dependencies`; the recommended approach pins them explicitly to the app's known-compatible ^18.0.0 to avoid silent drift.
- No `bundlerURL`, no external service, no custom bundler; all work is in-repo.
- No `next`/`next-ts` resurrection; the commented-out presets and their bundles in `presetFiles.ts` can be deleted (or left as comments) without affecting the active app.
- The `active: true` flag on `filesP5/sketch.js` is preserved (visible/readonly flags are not used).
- The `disabled` prop in `SandPreview.tsx` is currently unused and is not restored by this plan.
- Step 7 (user-decided 2026-12-05, unverified): -ts presets use environment 'create-react-app-typescript' — no shipped sandpack template sets it (react-ts ships 'create-react-app'); the value exists only in the client's auto-detection for the 'react-scripts-ts' package, which this app does not use; backend is external and unverified. Flipping back to 'create-react-app' is a 4-line edit if needed.
