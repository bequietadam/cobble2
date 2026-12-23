# HANDOFF — cobble2 — user-collection phase

Next.js 16 + Clerk + MongoDB + Sandpack code-editor site ("Cobbles"); phase: split the public collection — `/cairn` becomes the public-only gallery, new logged-in `/user/collection` page manages the user's own cobbles (rename, public checkbox, lists, create-list).

<!-- Parent-written only. Refresh cadence: every 3 steps after step 5 (5, 8, 11, 14…). -->

## DONE
- Plan set: `.plan/PLAN-ui.md` + CONTEXT-ui.md phase section (`e4905b0`); backfill-owner revision (`5a1f9e8`). Plan + all 16 assumptions approved by owner 2026-12-23.
- Branch `feat/user-collection` cut from `release/update` @ `aa0054f` (pending .plan docs committed there first).
- Step 1 — cobble types in `components/SandEditorLoaded.tsx` (`de6f5e1`): Cobble += userId?/isPublic?/lists?, exported ListDoc; tsc delta EMPTY.

## NEXT
- Steps 2–14 of `.plan/PLAN-ui.md` — commit-ledger mode: resume = "pick up the first step whose work is not yet committed" (`git log --oneline` on `feat/user-collection` vs step titles).

## Exact next step
- Step 2 — addCobble: server-side `getAuth(req)` + 401 gate + `userId`/`isPublic: false` at insert (`pages/api/addCobble.js`). [DISPATCHED]

## Decisions & gotchas
- Commits `step N: <title>` on `feat/user-collection`; never push; user owns branch operations.
- tsc baseline = 5 known presets residuals (PLAN-ui.md header, verified at `aa0054f`); every step's `tsc --noEmit` delta must be EMPTY; a new error = BLOCKED.
- NO `next build` gate (embed route broken by design); acceptance = grep + tsc-delta + git status only. No vision — no visual checks.
- Don't touch: `app/embed/**`, `presets/**`, `constants/presetFiles.ts`, `constants/presets.ts`.
- Scoped exception (owner-approved): `pages/api/addCobble.js`, `pages/api/editCobble.js` + `lib/` actions MAY gain auth/userId/isPublic/lists changes.
- `proxy.ts` IS loaded by Next 16 (`PROXY_FILENAME='proxy'`); `/user/*` middleware-protected, but the phase mandates server-side `auth()`/`getAuth()` everywhere anyway; proxy.ts NOT modified.
- User page lives at `app/(main)/user/collection/page.tsx` (inside `(main)` — there is no `app/layout.tsx`; `(main)/layout.tsx` holds ClerkProvider/html/body).
- Data model: cobble += `userId?`/`isPublic?`/`lists?` (list NAMES); new `lists` collection `{_id, userId, name}`; new cobbles default `isPublic: false`.
- Backfill (step 12–13, USER-ACTION ⚠️-VERIFY): `node scripts/backfill-public.js <clerkUserId>` sets `{isPublic:true, userId}` on `{userId:{$exists:false}}` docs — owner decision 2026-12-23: all existing cobbles become the operator's.
- Legacy write paths (editCobble/deleteCobble) use `{_id, $or:[{userId},{userId:{$exists:false}}]}`; new user-page actions use strict `{_id, userId}`.
- Read helpers (`getUserCobbles`/`getUserLists`) are plain modules — NOT `"use server"` (client-sent userId would be spoofable). Client never receives non-public docs (step 11 server-side filter).
- limit(20) on user list; NO nav change this phase; delete UI not added this phase (deleteCobble only hardened).

## Environmental constraints
- Shell: paths contain literal `(main)` — quote them (`"app/(main)/..."`); use `git -C` instead of `cd`.
- `.plan/cobbles-context.md` is 261KB — grep sections, never read whole.

## Open BLOCKED
- None.

## Active knobs
- Commits: per-step — Checkpoints: **run all steps without human pauses; stop only on BLOCKED, unexpected results, owner-decision points, or USER-ACTION** (owner instruction 2026-12-23 "continue all steps as long as nothing unexpected or requiring me double checking it happens"; supersedes per-step checkpoints).
- Model: 35B IQ3_XXS via local provider — Capabilities: vision no / browser no / network yes.