# HANDOFF — Sandpack customSetup migration

Source of truth: `.plan/PLAN-sandpack.md` (steps, acceptance, assumptions). Planting-scheme note: `.plan/HANDOFF.md` is the UI-migration bridge (`feat/update`).

## What
Migrate preset metadata out of baked `/package.json` code strings into `customSetup` + per-app `files`.

## Branch & baseline
- Branch: `feat/update-sandpack` @ `f07a945` (includes merged `feat/update-embed` @ `ae77d30` — embed fills viewport height + entry wiring). Not pushed.
- Baseline tsc (`npx tsc --noEmit`): 5 known pre-existing residuals only — `App.p.tsx` TS2503, `index.p.tsx` TS2307 + TS2345, 2× TS1192 (`presets/{react,react-ts}/index.ts` TS1192). Delta must stay EMPTY.
- Working tree: clean apart from the two plan files (`PLAN-sandpack.md` / `HANDOFF-sandpack.md`).

## DONE (each with its commit)
- Step 1 — `33c76cd`: real dependency maps for all 11 active presets (+ devDependencies for -ts react-family & typescript; p5.js/html-css-js left `{}`).
- Step 2 — `154ee41`: `/package.json` removed from all 11 active bundles (154 deletions). Untouched: next/next-ts, commented-out variants, `active: true` on sketch.js.
- Step 3 — `a1484fe`: both editor providers — live `customSetup={{ dependencies, devDependencies }}`.
- Step 4 — `f97c7c2`: both SandPreview branches — same `customSetup` (guarded `?? presets.react`).
- Step 5 — `1a73cf4` + `9d1b274`: `entry?: string` added to the Presets type; explicit `entry` on the 8 react-family presets (`/index.js` ×4, `/index.tsx` ×4); entry threaded through all 4 customSetup blocks.
- Fix — `6a39f0b`: dropdown Option → preset name extraction (`setPreset(option.name as Preset)`).
- Merge — `ae77d30`: `feat/update-embed` merged in (embed height fix; embed branch carries customSetup entry wiring).
- Step 6 — DONE (owner-verified 2026-12-04): save/edit/open/delete/gallery/embed/preset-change all verified. Unblocks Step 7.

## NEXT / REMAINING — Step 7 only
- Step 7 (plan, TODO) — Replace `template` with explicit `customSetup.environment` (user-decided 2026-12-05: **comment out, don't delete, the template attribute in the presets**):
  - `constants/presets.ts`: comment out the `template:` line in each of the 11 active presets (kept as comments); keep `template?: SandpackPredefinedTemplate` in the Presets type (optional, for reference) + the `SandpackPredefinedTemplate` import; add explicit `environment` per preset — react family → `"create-react-app"`; the four -ts presets → `"create-react-app-typescript"` (**owner-decided 2026-12-05, unverified** — no shipped sandpack template sets it; react-ts ships `create-react-app`; the value only exists for the client's auto-detection of the `react-scripts-ts` package, which this app does not use; backend is external and unverified); p5.js → `"static"`; typescript → `"parcel"`; html-css-js → `"parcel"`.
  - Add explicit `entry` to the three previously no-entry presets: p5.js → `"/index.html"` (static template's main), typescript → `"/index.ts"` (vanilla-ts template's main), html-css-js → `"/index.js"` (vanilla template's main) — so generated package.json doesn't throw.
  - `constants/presetFiles.ts`: add `active: true` to filesTypescript `/index.ts` and filesHtmlCssJs `/index.js` (p5.js already sets `active: true` on sketch.js) so the active-file tab stays on the main file — no template no longer provides a `main`, else the active file falls back to the first bundle file (/index.html).
  - 4 provider sites (SandEditor ~323, SandEditorLoaded ~333, SandPreview ~27 & ~63): remove the `template={...}` attribute; add `environment` to the existing customSetup block (SandEditor: `presets[preset].environment`; SandEditorLoaded: `presets[cobble.preset].environment`; SandPreview: both branches, `preset.environment`).
- Step 7 acceptance (all four): `npx tsc --noEmit` shows only the 5 known pre-existing residuals (no new errors); `grep -n "template" components/` returns nothing and `grep -n "template" constants/presets.ts` returns only commented-out lines (commented next/next-ts entries + the newly commented template lines); every active preset has explicit `environment`; p5.js/typescript/html-css-js each have explicit `entry`; filesTypescript `/index.ts` and filesHtmlCssJs `/index.js` each carry `active: true`. Implementation step — commit with git (`"step 7: ..."`, per-step convention) and mark Step 7 DONE.

## Gotchas
- Do NOT resurrect/delete commented-out `next`/`next-ts` presets or their bundles.
- `devDependencies: undefined` for non-`-ts` presets is expected/valid.
- SandEditorLoaded keeps bare `cobble.files` (NO cast); SandEditor keeps `presets[preset].files as SandpackFiles` — keep the asymmetry.
- `template` is still the environment/compiler/`main` source today (Step 7 replaces it: commented out in presets.ts, removed from the 4 provider sites — kept as comments, not deleted); p5.js already has active:true on sketch.js.
- Baseline tsc residuals unchanged; no build/dev run in plan context (owner verifies in the browser).
