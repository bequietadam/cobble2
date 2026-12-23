# HANDOFF — cobble2 — user-collection phase

Next.js 16 + Clerk + MongoDB + Sandpack code-editor site ("Cobbles"); phase: split the public collection — `/cairn` becomes the public-only gallery, new logged-in `/user/collection` page manages the user's own cobbles (rename, public checkbox, lists, create-list).

<!-- Parent-written only. Refresh cadence: every 3 steps after step 5 (5, 8, 11, 14…). -->

> **GATE CLOSED — EXECUTION COMPLETE (2026-12-23):** branch `feat/user-collection` @ `1968915`; steps 1–14 all committed/recorded (step 13 = USER-ACTION backfill matched=4/modified=4, owner run against .env.local DB) + post-gate owner-approved step 15 (deleteCobble API hardening). Step-14 audit 9/9 PASS; final review 14/14 YES against actual files. The loop stops here (nothing beyond the gate without owner approval). The flagged security finding is RESOLVED; the deploy ⚠️-VERIFY backfill item remains — see "Open for owner". Read `.plan/PLAN-ui.md` (header + Rules + Assumptions) and this file for the full ledger.

## DONE
- Plan set: `.plan/PLAN-ui.md` + CONTEXT-ui.md phase section (`e4905b0`); backfill-owner revision (`5a1f9e8`). Plan + all 16 assumptions approved by owner 2026-12-23.
- Branch `feat/user-collection` cut from `release/update` @ `aa0054f` (pending .plan docs committed there first).
- Step 1 — cobble types in `components/SandEditorLoaded.tsx` (`de6f5e1`): Cobble += userId?/isPublic?/lists?, exported ListDoc; tsc delta EMPTY.
- Step 2 — `pages/api/addCobble.js` (`3a57737`): getAuth(req) → 401 no userId; insert stamps server-resolved userId + isPublic:false; body never a userId source.
- Step 3 — `pages/api/editCobble.js` (`b767dd2`): getAuth + 401; filter `{_id, $or:[{userId},{userId:{$exists:false}}]}`; 403 on matchedCount 0; $set still only the 5 fields.
- Step 4 — `lib/deleteCobble.ts` (`14e554f`): await auth() + throw (before try/catch); ownership filter; revalidatePath('/cairn') kept.
- Step 5 — `components/CobbleList.tsx` (`57bbf5a`): useUser/deleteCobble gating stripped; guest branch (title Link + h4 + Chip + SandPreview) is the only variant; intermediate all-cobbles state live.
- Step 6 — `lib/getUserCobbles.ts` (`f8e6da5`): plain modules getUserCobbles(userId) (limit 20) + getUserLists(userId); NO "use server".
- Step 7 — `lib/updateCobble.ts` (`91a11da`): "use server" renameCobble + setCobblePublic; await auth() + throw; STRICT {_id, userId}; revalidatePath('/user/collection' ×2, '/cairn' ×1). Incident: runtime reported the step agent "failed" but it HAD completed — git-verified per failed-after-report protocol; no retry dispatched, no double work.
- Step 8 — `lib/userLists.ts` (`c2241cf`): "use server" createList / addCobbleToList ($addToSet + upsert-ensure lists doc via $setOnInsert) / removeCobbleFromList ($pull); auth + strict {_id, userId}; revalidatePath('/user/collection') ×3. Driver-6.20.0 `$pull` typing gap → update doc typed `Record<string, any>` (wire format unchanged); decision appended to CONTEXT-ui.md.
- Step 9 — `components/UserCobbleList.tsx` (`cd0b1b7`): "use client" mgmt UI; props {cobbles: CobbleServer[], lists: string[]}; rename Input→renameCobble, native checkbox→setCobblePublic, list select + new-list Input→addCobbleToList, per-list remove→removeCobbleFromList; try/catch + per-card AlertMessage; CobbleList container/grid pattern. Decisions (CONTEXT-ui.md): native checkbox/select (no repo UI piece added); no useEffect prop-sync (revalidate can't clobber in-flight edits); no delete UI (locked).
- Step 10 — `app/(main)/user/collection/page.tsx` (`ce389ed`): RSC auth gate — auth() from '@clerk/nextjs/server' (repo pattern won over kickoff hint; noted CONTEXT-ui.md) → redirect('/sign-in'); getUserCobbles+getUserLists JSON deep-copied (cairn pattern); listsDocs→string[] names; empty-state <p>; renders <UserCobbleList />.
- Step 11 — `lib/getCobbles.ts` (`c0c5ce7`): find({}) → find({ isPublic: true }) (limit 20 kept); server-side only — greps confirm no client-side isPublic filtering (.filter+isPublic = 0 matches). Transient: /cairn empty-ish until step-13 backfill (by design).
- Step 12 — `scripts/backfill-public.js` (`3bbcfd9`): CommonJS one-time migration; argv[2] Clerk userId validated FIRST (error+exit if not non-empty string), then MONGODB_URI guard (no dotenv; mirrors lib/mongodb.ts direct-env read); updateMany({userId:{$exists:false}},{$set:{isPublic:true,userId}}) on db('cobble').collection('cobbles'); logs matched/modified; idempotent via the filter. Script NOT run against any DB (that is step 13 USER-ACTION).
- Step 13 — USER-ACTION backfill (owner run 2026-12-23; no code commit by design): `node --env-file=.env.local scripts/backfill-public.js <clerkUserId>` → **matchedCount=4, modifiedCount=4** — all 4 legacy cobbles now isPublic:true + operator userId. ⚠️-VERIFY at deploy remains (production DB + real Clerk id + /cairn + owner collection re-check).
- Step 14 — read-only end-state audit (no commit by design): 9/9 PASS — tsc delta EMPTY, all greps, 12 step commits in aa0054f..HEAD, diff scope clean (no embed/presets/constants), no next build.
- Final review (read-only subagent): all 14 steps YES against actual files; 3 loose ends flagged → "Open for owner" below. FINAL GATE closed.
- Step 15 — OUT-OF-PLAN (owner-approved 2026-12-23, post-gate): `pages/api/deleteCobble.js` hardened (`1968915`) — sync getAuth(req)→401; legacy $or ownership filter; 403 on matchedCount 0; mirrors editCobble.js (b767dd2); response shape unchanged. node --check OK; tsc delta EMPTY.

## NEXT
- NONE — FINAL GATE closed 2026-12-23. The loop stops here (modes §7.6). Remaining items are owner/deploy-side: see "Open for owner".

## Open for owner (post-gate)
- ~~SECURITY~~ RESOLVED (owner-approved 2026-12-23): `pages/api/deleteCobble.js` hardened in step 15 (`1968915`) — getAuth→401 + $or ownership filter + 403 on no match. No action remains.
- Deploy ⚠️-VERIFY: re-run/confirm the backfill against PRODUCTION with a real Clerk id (step 13 ran against the owner's local .env.local DB); then re-check /cairn + owner collection there.
- By design (not bugs): no nav link to /user/collection (direct-URL only); the legacy `$or:{$exists:false}` branch in editCobble/deleteCobble is effectively dead code post-backfill (all 4 docs owned) — harmless.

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
- FINAL GATE closed 2026-12-23 (review 14/14 YES). Nothing beyond the gate without explicit owner approval (out-of-plan protocol); the flagged `pages/api/deleteCobble.js` authz finding was resolved post-gate by owner-approved step 15 (`1968915`).

## Environmental constraints
- `tsc --noEmit` intermittently EXITS 2 while printing exactly the baseline errors (seen at steps 1, 4, 8, 9, 10, 11; re-runs exit 1 with identical output). Trust the OUTPUT delta vs the 5 recorded residuals, NOT the exit code.
- Shell: paths contain literal `(main)` — quote them (`"app/(main)/..."`); use `git -C` instead of `cd`.
- `.plan/cobbles-context.md` is 261KB — grep sections, never read whole.

## Open BLOCKED
- None.

## Active knobs
- Commits: per-step — Checkpoints: **run all steps without human pauses; stop only on BLOCKED, unexpected results, owner-decision points, or USER-ACTION** (owner instruction 2026-12-23 "continue all steps as long as nothing unexpected or requiring me double checking it happens"; supersedes per-step checkpoints).
- Model: 35B IQ3_XXS via local provider — Capabilities: vision no / browser no / network yes.