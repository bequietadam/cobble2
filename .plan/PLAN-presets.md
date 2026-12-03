# PLAN: Preset Migration — one folder per preset

> Model budget: ~24 steps. Each step touches at most 1–2 files and 1 logical unit
> (one preset, one component batch).
> Context rule: each step may read **only** the files listed under "Reads".

Status legend: `TODO` / `IN_PROGRESS` / `DONE` / `BLOCKED`

**Scope note (do NOT imply a build):** this project has no reliable `next build`
gate. Acceptance for every code step is `node_modules/.bin/tsc --noEmit` plus
grep/file checks — never a build. The final plan must not claim otherwise.

## Step 1 — Branch
- **Goal:** Create `feat/update-presets` from `feat/update-embed` @ `5a4d4fb`.
- **Reads:** `.plan/CONTEXT-presets.md` (branch rule), `constants/presets.ts` (head context)
- **Writes:** none (branch only)
- **Acceptance:** `git status --short` reviewed; `git branch --show-current` → `feat/update-presets`; HEAD = `5a4d4fb`; tree clean (or the known untracked `.plan/*` / modified `.plan/HANDOFF.md` + `.plan/cobbles-context.md` items from the embed work are accounted for and kept out of the commit).
- **Status:** TODO
- **Summary:** —

## Step 2 — Delete 5 empty scaffolding dirs
- **Goal:** Remove the 5 leftover empty dirs instead of filling them.
- **Reads:** `presets/` (dir listing)
- **Writes:** delete `presets/@react-three/`, `presets/framer-motion/`, `presets/html-css-js/`, `presets/p5/`, `presets/styled-components/`
- **Acceptance:** `ls presets/` shows only `index.ts`, `react/`, `react-ts/`; no remaining `@react-three/`, `framer-motion/`, `html-css-js/`, `p5/`, `styled-components/` dirs.
- **Status:** TODO
- **Summary:** —

## Step 3 — Baseline capture
- **Goal:** Record the exact tsc baseline on the new branch.
- **Reads:** none (command output)
- **Writes:** none (record into cross-step notes in this file)
- **Acceptance:** `node_modules/.bin/tsc --noEmit` → exactly the 5 recorded baseline errors (`App.p.tsx` TS2503; `index.p.tsx` TS2307 + TS2345; `react-ts/index.ts` TS1192; `react/index.ts` TS1192); `git status` clean apart from the Step 1 .plan items; counts copied into "Cross-step notes" below.
- **Status:** TODO
- **Summary:** —

## Step 4 — TS-ignore decision (record, not implement)
- **Goal:** Finalize the TS-ignore mechanism decision into `.plan/CONTEXT-presets.md` and the plan's cross-step notes.
- **Reads:** `.plan/CONTEXT-presets.md` (TS program rule section)
- **Writes:** `.plan/CONTEXT-presets.md` (2–3 line fix — the "Chosen mechanism" paragraph)
- **Acceptance:** CONTEXT-presets.md now states PRIMARY = build-time generated manifest (`scripts/build-presets.mjs` → `presets/<key>/registry.ts`; committed; `prebuild`/`predev` hook); FALLBACK = `@payloads/*` import-map-style alias (`@payloads/<key>/<file>` → tsconfig `paths` → `types/payload-stub.d.ts`) — TS-side verified, runtime-unverified, NOT chosen; ambient `declare module` declarations rejected (measured); `.pcss` naming retained, never renamed.
- **Status:** TODO
- **Summary:** —

## Step 4b — Delete commented-out blocks from `constants/presetFiles.ts`
- **Goal:** Remove every commented-out preset block/entry from `constants/presetFiles.ts`; keep the `presetFiles` object at the end byte-identical.
- **Reads:** `constants/presetFiles.ts` (whole file)
- **Writes:** `constants/presetFiles.ts` (deletions only)
- **Acceptance:** Fully commented-out preset blocks gone (`filesNextTs00`, `filesFramerMotion00`, `filesReactThree00`, `filesHtmlCss`, `filesHtmlCssJs00`); internal commented-out entries gone (react's `// visible: false, // readonly: true` flags; p5's commented `/index.js` entry); payload template-string content untouched (e.g. `//full screen canvas` inside `/sketch.js`, the malformed `</>` script tag in `/index.html`, commented lines inside `/tsconfig.json`); `const presetFiles = { … }` and its 13 references remain byte-identical; `node_modules/.bin/tsc --noEmit` → delta empty (5 baseline errors unchanged); every line-number reference to `constants/presetFiles.ts` in Steps 7–17 in this plan is updated to block names.
- **Status:** TODO
- **Summary:** —

## Step 5a — Write the generator
- **Goal:** Create `scripts/build-presets.mjs` that reads `presets/<key>/files/**` and emits `presets/<key>/registry.ts` with payload content inlined as JSON-string literals keyed by virtual path (`/App.jsx`, `/public/index.html`, …). The script supports a dry-run/`--check` mode that reports what it would generate without writing files.
- **Reads:** `presets/react/index.ts`, `presets/react-ts/index.ts` (reference pattern)
- **Writes:** `scripts/build-presets.mjs` (new)
- **Acceptance:** `node --check scripts/build-presets.mjs` exits 0; `node scripts/build-presets.mjs --check` exits 0, reports the two reference presets as generated, writes nothing (`git status` shows only the new script); `presets/react/files/**` and `presets/react-ts/files/**` remain byte-identical; `node_modules/.bin/tsc --noEmit` → delta empty (5 baseline errors — nothing is repointed yet).
- **Status:** TODO
- **Summary:** —

## Step 5b — Generate + commit the reference registries
- **Goal:** Run the generator for the two reference presets and commit the generated registries.
- **Reads:** `scripts/build-presets.mjs`
- **Writes:** `presets/react/registry.ts` + `presets/react-ts/registry.ts` (new, committed)
- **Acceptance:** `presets/react/registry.ts` + `presets/react-ts/registry.ts` generated; re-running the generator produces no diff (idempotent); `presets/react/files/**` and `presets/react-ts/files/**` remain byte-identical; git status shows exactly the two new `registry.ts` files (plus the Step 1 .plan bridge items).
- **Status:** TODO
- **Summary:** —

## Step 5c — Repoint the reference presets + package.json hook
- **Goal:** Re-point the two reference presets at the generated registries and add the `prebuild`/`predev` hook to `package.json`.
- **Reads:** `presets/react/index.ts`, `presets/react-ts/index.ts`, `package.json`
- **Writes:** `presets/react/index.ts`, `presets/react-ts/index.ts` (imports now from `./registry`), `package.json` (`prebuild`/`predev` hook)
- **Acceptance:** `node_modules/.bin/tsc --noEmit` → 0 errors; `presets/react/files/**` and `presets/react-ts/files/**` remain byte-identical; re-running the generator produces no diff; plain `next dev` remains unbroken (registries committed, not gitignored); `presets/index.ts` untouched.
- **Status:** TODO
- **Summary:** —

## Step 6 — OPTIONAL NEWNEWNEW cleanup (owner-gated, NOT blocking)
- **Goal:** Remove leftover `Hello React world NEWNEWNEW` test content from `presets/react/files/App.p.jsx` (owner may SKIP this step).
- **Reads:** `presets/react/files/App.p.jsx`
- **Writes:** `presets/react/files/App.p.jsx` (one line, only if owner approves)
- **Acceptance:** skipped or the file reads `Hello React world`, matching everywhere else; either way the step is recorded as its own honest outcome, never a gate for Steps 7–21.
- **Status:** TODO
- **Summary:** —

## Step 7 — styled-components
- **Goal:** Migrate the `styled-components` preset to a folder.
- **Reads:** `constants/presets.ts` (styled-components entry); `constants/presetFiles.ts` (`filesStyledComponents`)
- **Writes:** `presets/styled-components/index.ts` (new), `presets/styled-components/files/**` (raw payloads, verbatim), generated `presets/styled-components/registry.ts`
- **Acceptance:** `node_modules/.bin/tsc --noEmit` → 0 errors; every payload file byte-identical to its source block, `.pcss` naming retained; files record keeps the preset's existing shape (`/App.js`, `/index.js`, `/package.json`, `/public/index.html`, `/styles.css`).
- **Status:** TODO
- **Summary:** —

## Step 8 — styled-components-ts
- **Goal:** Migrate the `styled-components-ts` preset.
- **Reads:** `constants/presets.ts` (styled-components-ts entry); `constants/presetFiles.ts` (`filesStyledComponentsTs`)
- **Writes:** `presets/styled-components-ts/index.ts` (new), `presets/styled-components-ts/files/**` (raw, verbatim), `presets/styled-components-ts/registry.ts` (generated)
- **Acceptance:** `node_modules/.bin/tsc --noEmit` → 0 errors; payloads byte-identical; `.pcss` retained for CSS-ish payloads.
- **Status:** TODO
- **Summary:** —

## Step 9 — framer-motion
- **Goal:** Migrate the `framer-motion` preset.
- **Reads:** `constants/presets.ts` (framer-motion entry); `constants/presetFiles.ts` (`filesFramerMotion`)
- **Writes:** `presets/framer-motion/index.ts` (new), `presets/framer-motion/files/**` (raw, verbatim), `presets/framer-motion/registry.ts` (generated)
- **Acceptance:** `node_modules/.bin/tsc --noEmit` → 0 errors; payloads byte-identical.
- **Status:** TODO
- **Summary:** —

## Step 10 — framer-motion-ts
- **Goal:** Migrate the `framer-motion-ts` preset.
- **Reads:** `constants/presets.ts` (framer-motion-ts entry); `constants/presetFiles.ts` (`filesFramerMotionTs`)
- **Writes:** `presets/framer-motion-ts/index.ts` (new), `presets/framer-motion-ts/files/**` (raw, verbatim), `presets/framer-motion-ts/registry.ts` (generated)
- **Acceptance:** `node_modules/.bin/tsc --noEmit` → 0 errors; payloads byte-identical.
- **Status:** TODO
- **Summary:** —

## Step 11 — @react-three
- **Goal:** Migrate the `@react-three` preset.
- **Reads:** `constants/presets.ts` (@react-three entry); `constants/presetFiles.ts` (`filesReactThree`)
- **Writes:** `presets/@react-three/index.ts` (new), `presets/@react-three/files/**` (raw, verbatim), `presets/@react-three/registry.ts` (generated)
- **Acceptance:** `node_modules/.bin/tsc --noEmit` → 0 errors; payloads byte-identical (folder name includes literal `@` — treat as-is).
- **Status:** TODO
- **Summary:** —

## Step 12 — @react-three-ts
- **Goal:** Migrate the `@react-three-ts` preset.
- **Reads:** `constants/presets.ts` (@react-three-ts entry); `constants/presetFiles.ts` (`filesReactThreeTs`)
- **Writes:** `presets/@react-three-ts/index.ts` (new), `presets/@react-three-ts/files/**` (raw, verbatim), `presets/@react-three-ts/registry.ts` (generated)
- **Acceptance:** `node_modules/.bin/tsc --noEmit` → 0 errors; payloads byte-identical.
- **Status:** TODO
- **Summary:** —

## Step 13 — p5.js
- **Goal:** Migrate the `p5.js` preset and preserve the `active: true` flag.
- **Reads:** `constants/presets.ts` (p5.js entry); `constants/presetFiles.ts` (`filesP5` — active block, ~80 lines, read in one pass; the dead commented-out `/index.js` entry was removed by Step 4b — do not re-create it)
- **Writes:** `presets/p5.js/index.ts` (new), `presets/p5.js/files/**` (raw, verbatim), `presets/p5.js/registry.ts` (generated)
- **Acceptance:** `node_modules/.bin/tsc --noEmit` → 0 errors; payload set contains only `/index.html` (p5 CDN script tags kept verbatim), `/sketch.js` (**must keep `active: true`**), `/styles.css`, `/package.json`; the dead `/index.js` comment block is absent.
- **Status:** TODO
- **Summary:** —

## Step 14 — typescript
- **Goal:** Migrate the `typescript` preset and keep the malformed script tag.
- **Reads:** `constants/presets.ts` (typescript entry); `constants/presetFiles.ts` (`filesTypescript` — active payload, ~74 lines; the dead `filesReactThree00` block was removed by Step 4b — do not re-create or migrate it; the active set has no commented-out payload files)
- **Writes:** `presets/typescript/index.ts` (new), `presets/typescript/files/**` (raw, verbatim), `presets/typescript/registry.ts` (generated)
- **Acceptance:** `node_modules/.bin/tsc --noEmit` → 0 errors; `/index.html` keeps the malformed `</>`-style script tag verbatim; payload set = `/index.html`, `/index.ts`, `/package.json`, `/styles.css`, `/tsconfig.json`; no commented-out payload file carried over.
- **Status:** TODO
- **Summary:** —

## Step 15 — html-css-js
- **Goal:** Migrate the `html-css-js` preset.
- **Reads:** `constants/presets.ts` (html-css-js entry); `constants/presetFiles.ts` (`filesHtmlCssJs`, ~55 lines)
- **Writes:** `presets/html-css-js/index.ts` (new), `presets/html-css-js/files/**` (raw, verbatim), `presets/html-css-js/registry.ts` (generated)
- **Acceptance:** `node_modules/.bin/tsc --noEmit` → 0 errors; payloads byte-identical (`/index.html`, `/index.js`, `/package.json`, `/styles.css`); external resources include the jQuery CDN URL.
- **Status:** TODO
- **Summary:** —

## Step 16 — next (dormant — migrated, commented out)
- **Goal:** Migrate the legacy-Next `next` preset as a folder; keep it commented out of the registry.
- **Reads:** `constants/presets.ts` (next entry); `constants/presetFiles.ts` (`filesNext`, ~79 lines)
- **Writes:** `presets/next/index.ts` (new), `presets/next/files/**` (raw, verbatim), `presets/next/registry.ts` (generated)
- **Acceptance:** `node_modules/.bin/tsc --noEmit` → 0 errors; payloads byte-identical; folder migrated but the registry entry remains commented out (Step 18).
- **Status:** TODO
- **Summary:** —

## Step 17 — next-ts (dormant — migrated, commented out)
- **Goal:** Migrate the legacy-Next `next-ts` preset as a folder; keep it commented out of the registry.
- **Reads:** `constants/presets.ts` (next-ts entry); `constants/presetFiles.ts` (`filesNextTs`, **~705 lines — honestly does NOT fit a single 300-line read; read in slices (~150–200 lines each)**)
- **Writes:** `presets/next-ts/index.ts` (new), `presets/next-ts/files/**` (raw, verbatim), `presets/next-ts/registry.ts` (generated)
- **Acceptance:** `node_modules/.bin/tsc --noEmit` → 0 errors; payloads byte-identical; registry entry stays commented out (Step 18).
- **Status:** TODO
- **Summary:** —

## Step 18 — Registry wiring
- **Goal:** Rewrite `presets/index.ts` to mirror the old registry with dormant entries commented out.
- **Reads:** `presets/index.ts`, `constants/presets.ts` (registry entry shape, lines 15–104)
- **Writes:** `presets/index.ts` (rewrite: re-export 11 active presets — react, react-ts, styled-components, styled-components-ts, framer-motion, framer-motion-ts, @react-three, @react-three-ts, p5.js, typescript, html-css-js — + 2 commented-out entries (next, next-ts) mirroring the old commented comments with the new imports; `export default presets` + `Preset` type + `Presets` type)
- **Acceptance:** `presets/index.ts` compiles; `node_modules/.bin/tsc --noEmit` → 0 errors; old comment style for `next`/`next-ts` preserved (imports as `next`/`nextTs`, `template: "nextjs"`, commented-out files entries).
- **Status:** TODO
- **Summary:** —

## Step 19 — Import flip
- **Goal:** Flip the 4 components from `@constants/presets` to `@presets`.
- **Reads:** `components/SandEditor.tsx`, `components/SandEditorLoaded.tsx`, `components/SandPreview.tsx`, `components/PresetDropdown.tsx`
- **Writes:** the 4 component files (import lines only)
- **Acceptance:** `grep -rn '@constants/presets' components/` → 0 hits; `node_modules/.bin/tsc --noEmit` → 0 errors; every component still imports `presets` / `Preset` from `@presets`.
- **Status:** TODO
- **Summary:** —

## Step 20 — Final sweep
- **Goal:** Verify the whole migration against the baseline.
- **Reads:** `.plan/CONTEXT-presets.md` (cross-reference)
- **Writes:** `.plan/CONTEXT-presets.md` status line (if a status section is added), and/or plan status updates
- **Acceptance:** `node_modules/.bin/tsc --noEmit` → 0 errors vs the 5-error baseline (delta 5 → 0); `grep -rn '@constants/presets' components/` → none; no active-src file references `constants/presetFiles`; `grep -rn -E '\*\.p\.' src components app pages` over active src → no TS file imports `*.p.*` payloads (only `registry.ts` imports content strings); `git status` reviewed.
- **Status:** TODO
- **Summary:** —

## Step 21 — Final review
- **Goal:** Read the plan + CONTEXT, spot-check 2–3 steps, report.
- **Reads:** `.plan/PLAN-presets.md`, `.plan/CONTEXT-presets.md`
- **Writes:** none (report)
- **Acceptance:** Plan has no gated/blocking optional step; CONTEXT reflects the chosen mechanism; spot-checked steps match implementation; final report delivered.
- **Status:** TODO
- **Summary:** —

## Cross-step notes
- **Baseline (to fill in at Step 3):** 5 tsc errors on `feat/update-embed` @ `5a4d4fb` — `App.p.tsx` TS2503; `index.p.tsx` TS2307 + TS2345; `react-ts/index.ts` TS1192; `react/index.ts` TS1192. Expected delta at Step 20: **0 errors**.
- **`.pcss` rule:** CSS-ish payloads stay `.pcss`; never renamed to `.p.css`. Do not touch payload content.
- **`registry.ts` is generated and committed** — `scripts/build-presets.mjs` inlines payload content as JSON-string literals keyed by virtual path; `prebuild`/`predev` keep it fresh; plain `next dev` works without a build gate.
- **Payload files stay raw** — `presets/<key>/files/**` are the source of truth; no TS file ever imports them (registry.ts imports content strings, not payload files).
- **NEWNEWNEW cleanup** is optional and owner-gated (Step 6) — never a gated blocking step; Steps 7–21 proceed regardless.
- **Commented-out blocks (Step 4b):** every commented-out preset/entry block in `constants/presetFiles.ts` is deleted (the `presetFiles` export object stays byte-identical); later steps reference the active blocks by name, never by line number.
- **No build gate:** the plan must not claim a `next build` passes; acceptance is `tsc --noEmit` + greps.
- **Branch reality (Step 1):** the embed work left untracked `.plan/CONTEXT-embed.md`, `.plan/HANDOFF-embed.md`, `.plan/PLAN-embed.md` and modified `.plan/HANDOFF.md` + `.plan/cobbles-context.md` in the working tree. Branch creation must either account for these (commit/stash) or leave them untouched; do not commit embed plan files as part of preset work.

## Assumptions
- `html-css` is **unmigratable** — its payload never existed in `presetFiles.ts` — excluded from the sweep; Step 4b removes the only dead commented outline, so html-css is fully excluded by the sweep; do not fake it.
- `next` / `next-ts` are migrated as folders but **kept commented out** in the registry (dormant by design) — do not activate them.
- `presets/react/files/App.p.jsx` contains leftover `Hello React world NEWNEWNEW` test content; cleanup is **optional** (owner may skip) and must never block later steps.
- The generated-manifest build-time approach is chosen over the `@payloads/*` import-map-style alias — the alias is runtime-unverified (Turbopack does not obviously honor tsconfig `paths` for runtime resolution without explicit `resolveAlias`) and would leave the app broken with no reliable build gate.
- `presets/react/files/App.p.jsx` and `presets/react-ts/files/*` stay **byte-identical** to the committed content; only `registry.ts` import + `index.ts` repoint change.
