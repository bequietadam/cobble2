# HANDOFF — Sandpack customSetup migration

Source of truth: `.plan/PLAN-sandpack.md` (steps, acceptance, assumptions). Planting-scheme note: `.plan/HANDOFF.md` is the UI-migration bridge (`feat/update`).

## What

Migrate preset metadata out of baked `/package.json` code strings into `customSetup` + per-app `files`:
- `constants/presets.ts` carries real dependency maps (+ optional `devDependencies`).
- `constants/presetFiles.ts` no longer carries `/package.json` in the 11 active bundles.
- 4 provider sites pass `customSetup={{ dependencies, devDependencies }}` (incomplete `entry` — see NEXT).

## Branch & baseline

- Branch: `feat/update-sandpack` @ `f97c7c2` (4 commits, from `feat/update-embed` @ `a85630e`; not pushed).
- Baseline tsc (`npx tsc --noEmit`): 5 known pre-existing residuals only — `App.p.tsx` TS2503,
  `index.p.tsx` TS2307 + TS2345, 2× TS1192. Delta must stay EMPTY every step.
- Working tree (as of this handoff): clean EXCEPT uncommitted `.plan/PLAN-sandpack.md` (Steps 1–4 DONE edits, code-only commits by design).

## DONE (each with its commit)

- Step 1 — DONE `33c76cd`: `constants/presets.ts` — real dependency maps for all 11 active presets (react/react-dom pinned ^18.0.0; -ts react-family + typescript carry devDependencies; p5.js & html-css-js left `{}`).
- Step 2 — DONE `154ee41`: `constants/presetFiles.ts` — `/package.json` removed from all 11 active bundles (154 deletions). Untouched: filesNext/filesNextTs, commented-out variants, export map, `active: true` on sketch.js.
- Step 3 — DONE `a1484fe`: both editor providers — live `customSetup={{ dependencies, devDependencies }}`. No entry/environment yet.
- Step 4 — DONE `f97c7c2`: both SandPreview branches — same `customSetup`. Guarded lookup `?? presets.react` unchanged.

## NEXT — Step 5 — react-family entry wiring

- Goal: confirm `customSetup.entry` overrides template `main` (react → `/App.js`, react-ts → `/App.tsx`) so the app's intended
  entry (`/index.js` / `/index.tsx`) is used — or add `entry` explicitly per react-family preset.
- Touches: `constants/presets.ts` (entry field on the 11 entries, 11 lines), nothing else.
- Step 6 (owner-only, manual browser check): after Step 5, hand off — do NOT run build/dev here.

## Gotchas

- Do NOT resurrect or delete the commented-out `next`/`next-ts` presets or their bundles.
- Code-only commits: `.plan/PLAN-sandpack.md` status/summary edits accumulate across steps — commit it with the last step (or at the handoff end), don't mix it into step commits.
- `devDependencies: undefined` for non-`-ts` presets is expected and valid.
- `SandEditorLoaded.tsx` keeps bare `cobble.files` (NO cast); SandEditor keeps `presets[preset].files as SandpackFiles`. Keep that asymmetry.

## BLOCKED

None. Step 5 pending.
