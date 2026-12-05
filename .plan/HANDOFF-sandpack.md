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
- Step 7 — `6f83b1e` (`"step 7: replace template with explicit customSetup.environment"`): `template:` lines commented out in presets.ts (kept as comments); explicit `environment` added to all 11 active presets + `entry` added to p5.js/typescript/html-css-js; `active: true` added to filesTypescript `/index.ts` and filesHtmlCssJs `/index.js`; `template=` removed from all 4 provider sites, `environment` added to each customSetup block. tsc unchanged (5 known residuals). Status DONE (plan commit `95cc8a6`).

## NEXT / REMAINING — none — all steps DONE
- Steps 1–7 all DONE on `feat/update-sandpack`. No remaining plan work.

## Gotchas
- Do NOT resurrect/delete commented-out `next`/`next-ts` presets or their bundles.
- `devDependencies: undefined` for non-`-ts` presets is expected/valid.
- SandEditorLoaded keeps bare `cobble.files` (NO cast); SandEditor keeps `presets[preset].files as SandpackFiles` — keep the asymmetry.
- `template` is commented out in presets.ts (kept as comments, not deleted) and removed from all 4 provider sites; `environment` now comes from `customSetup.environment`; p5.js already has active:true on sketch.js.
- Owner-decided 2026-12-05 (unverified): the four -ts presets use `create-react-app-typescript` — no shipped sandpack template sets it (react-ts ships `create-react-app`); the value only exists for client auto-detection of `react-scripts-ts`, which this app does not use; backend is external and unverified. Flip-back path: edit the 4 -ts `environment` lines → `create-react-app`.
- `grep -n "template" constants/presets.ts` now returns the type line (`template?: SandpackPredefinedTemplate`) plus only commented-out lines — the type line is kept intentionally (kept for reference).
- Baseline tsc residuals unchanged; no build/dev run in plan context (owner verifies in the browser).
