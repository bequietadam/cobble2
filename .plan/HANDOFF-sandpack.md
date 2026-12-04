# HANDOFF — Sandpack customSetup migration

Source of truth: `.plan/PLAN-sandpack.md` (steps, acceptance, assumptions). Planting-scheme note: `.plan/HANDOFF.md` is the UI-migration bridge (`feat/update`).

## What
Migrate preset metadata out of baked `/package.json` code strings into `customSetup` + per-app `files`.

## Branch & baseline
- Branch: `feat/update-sandpack` @ `ae77d30` (includes merged `feat/update-embed` @ `a55a8e2` — embed height fix + embed docs). Not pushed.
- Baseline tsc (`npx tsc --noEmit`): 5 known pre-existing residuals only — `App.p.tsx` TS2503, `index.p.tsx` TS2307 + TS2345, 2× TS1192 (`presets/{react,react-ts}/index.ts` TS1192). Delta must stay EMPTY.
- Working tree: clean. Plan-status edits are committed (`eacc5bb`); no uncommitted plan files.

## DONE (each with its commit)
- Step 1 — `33c76cd`: `constants/presets.ts` — real dependency maps for all 11 active presets (+ devDependencies for -ts react-family & typescript; p5.js/html-css-js left `{}`).
- Step 2 — `154ee41`: `constants/presetFiles.ts` — `/package.json` removed from all 11 active bundles (154 deletions). Untouched: next/next-ts, commented-out variants, `active: true` on sketch.js.
- Step 3 — `a1484fe`: both editor providers — live `customSetup={{ dependencies, devDependencies }}`.
- Step 4 — `f97c7c2`: both SandPreview branches — same `customSetup` (guarded `?? presets.react`).
- Step 5 — `1a73cf4` + `9d1b274`: `entry?: string` added to the Presets type; explicit `entry` on the 8 react-family presets (`/index.js` ×4, `/index.tsx` ×4); **entry threaded through all 4 customSetup blocks**.
- Fix — `6a39f0b`: dropdown Option → preset name extraction in SandEditor/SandEditorLoaded (`setPreset(option.name as Preset)`); `onChangePreset: (option: Option) => void` prop type tightened.
- Merge — `ae77d30`: `feat/update-embed` merged in — embed fills viewport height (`height:'100%'` on embed-branch SandpackLayout + SandpackPreview); embed branch also carries the customSetup entry wiring; gallery path unchanged.

## Owner-verified (2026-12-04)
Saving, editing, opening, deleting, gallery previews, embed all work; preset changing works (post-fix). Known non-blocking: collection-page styling (noted by owner, not fixed); unrelated `allow-presentation` sandbox-flag console warning.

## NEXT
- No Step 7 defined in `PLAN-sandpack.md` (Steps 1–6 only). Steps 1–5 DONE; **Step 6 = owner-only manual browser check** (owner runs it, not the agent; do NOT run build/dev). Owner already verified Step 6 items (save/edit/open/delete/gallery/embed/preset-change) as of 2026-12-04.
- Open/undecided: the user's idea to **NOT use `template` anymore** was NOT carried out — `template` is still passed in all 4 provider sites and declared in all 11 presets (deliberate plan choice: option (b) keep template + files). Template removal would be a NEW step: explicit `customSetup.environment` per preset instead of `template`, all files via `files`, explicit `entry`.
- If continuing in a new session: fresh kickoff with this handoff + plan; confirm with the user what Step 7 means (final review / template-removal / other) before doing anything.

## Gotchas
- Do NOT resurrect/delete commented-out `next`/`next-ts` presets or their bundles.
- `devDependencies: undefined` for non-`-ts` presets is expected/valid.
- SandEditorLoaded keeps bare `cobble.files` (NO cast); SandEditor keeps `presets[preset].files as SandpackFiles`. Keep asymmetry.
- `template` is still the environment/compiler/`main` source; only `entry` comes from `customSetup`.
