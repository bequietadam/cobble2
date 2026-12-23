# PLAN: cobble2 — user-collection phase

> Model budget: ~14 steps, sized for 35B IQ3_XXS (local provider) — each step touches at most 1
> file and 1 logical unit. No vision ⇒ no visual verification; acceptance = grep / tsc-delta /
> code reading only.
> Context rule: each step may read **only** the files listed under "Reads".
> Progress mode: **commit-ledger** — no Status fields; git is the truth; resume = "pick up the
> first step whose work is not yet committed" (check `git log --oneline` on `feat/user-collection`
> against the step titles below).
> Kickoff parameters: Model 35B IQ3_XXS via local provider; commits **per-step**
> (`step N: <title>` on `feat/user-collection`, starting at `aa0054f`); checkpoints **every step**;
> capabilities: vision no / browser no / network yes.
>
> **Baseline tsc record (verified 2026-12-23 at `feat/user-collection` @ `aa0054f`,
> `node_modules/.bin/tsc --noEmit`, exit 1 — exactly 5 known residuals):**
> - `presets/react-ts/files/App.p.tsx(1,32)`: TS2503 Cannot find namespace 'JSX'.
> - `presets/react-ts/files/index.p.tsx(5,17)`: TS2307 Cannot find module './App'.
> - `presets/react-ts/files/index.p.tsx(7,25)`: TS2345 HTMLElement|null not assignable to Container.
> - `presets/react-ts/index.ts(3,8)`: TS1192 no default export.
> - `presets/react/index.ts(2,8)`: TS1192 no default export.
> Every step's `tsc --noEmit` delta vs this baseline **must be EMPTY** (new errors = BLOCKED, not
> tolerated). These 5 are tolerated identically everywhere.
>
> **Inherited conventions:** `.plan/CONTEXT-ui.md` (binding) — ui component API, Tailwind v4
> tokens, motion/react, commit grammar, tsc-delta protocol, don't-touch list.
> **Don't-touch:** `app/embed/**` (broken by design), `presets/**` (except the 2 index.ts files
> already done), `constants/presetFiles.ts`, `constants/presets.ts`, no `next build` as a gate
> (fails by design on embed route). Shell: quote `"(main)"` paths; use `git -C`.
> **Scoped exception (owner-approved via this feature request):** this phase MAY touch
> `pages/api/addCobble.js`, `pages/api/editCobble.js` and `lib/` server actions to add
> userId/isPublic/list handling with server-side auth — the CONTEXT-ui.md "do NOT touch pages/api"
> rule is lifted for these files only.

## Sources (read in this order)
- none (feature request + owner decisions + `.plan/CONTEXT-ui.md` + `.plan/cobbles-context.md`
  §7.4 lines 1073–1091 and §9.5 line 1453, read by the planner).

## Assumptions (locked decisions — non-negotiable on resume)
1. **Route placement:** new page at `app/(main)/user/collection/page.tsx` (route `/user/collection`).
   Rejected alternative: the user's literal example `app/user/collection.tsx` outside the group —
   there is NO `app/layout.tsx`; `app/(main)/layout.tsx` is the only layout providing `html`/`body`,
   `globals.css`, `ClerkProvider`, and the transition template. A route outside `(main)` would have
   no root layout and would need a duplicate layout to get Clerk wiring. Inside `(main)` inherits
   everything for free.
2. **Intermediate "show all cobbles" state is its own committed step** (step 5: strip user checks,
   still show all cobbles), and the public-only filter is a later step (step 11). Rejected
   alternative: collapsing both into one step — the user's phrasing ("for now it just shows all
   cobbles… then change to public-only") asks for both states, and per-step commits give a
   checkpoint between them.
3. **Data model:** cobble docs gain `userId?: string` (Clerk user id, set server-side at insert;
   legacy docs have NO userId), `isPublic?: boolean` (new cobbles default `false`),
   `lists?: string[]` (list NAMES). New collection `lists`: `{ _id, userId, name }`.
   Rejected alternative: `cobbles.lists` as list-`_id` references — needs a join to render names
   and rename propagation; list names are per-user and never rendered on the public page, so
   cross-user name collisions are harmless.
4. **Backfill assigns the operator as owner** (owner decision 2026-12-23 — supersedes the earlier
   "legacy cobbles have no owner" stance). Backfill (steps 12–13) sets BOTH `isPublic: true` AND
   `userId` (the operator's Clerk user id, supplied at run time as a required script argument:
   `node scripts/backfill-public.js <clerkUserId>`; a non-empty-string check on the argument is
   enough). Rejected alternative: ownerless backfill — owner decision 2026-12-23: all existing
   cobbles become the operator's. New limitation: the operator must supply a real, existing Clerk
   user id (⚠️-VERIFY at run time). Interaction note: after the backfill, legacy docs HAVE owners;
   the assumption-(5) `$or: [{ userId }, { userId: { $exists: false } }]` legacy filter stays
   UNCHANGED (still needed for docs unowned at that moment; harmless afterwards).
5. **Ownership filter on the legacy write paths** (`editCobble`, `deleteCobble`):
   `{ _id, $or: [{ userId }, { userId: { $exists: false } }] }` — owned docs require a userId
   match; legacy docs (no userId) keep today's behavior (any signed-in user) instead of becoming
   permanently uneditable. Rejected alternative: strict `{ _id, userId }` matching — would silently
   break edit/delete of every legacy doc until an owner is assigned (unowned pre-backfill, assumption 4).
   The NEW user-page actions (step 7/8) operate only on the user's OWN cobbles, so they use strict
   `{ _id, userId }` matching.
6. **Auth gate shape:** `auth()` from `@clerk/nextjs/server` in the RSC page +
   `redirect('/sign-in')` when no userId (the route exists: `app/(main)/sign-in/[[...sign-in]]`).
   Rejected alternatives: `auth.protect()` (coarser, harder to test) and middleware-only
   (proxy.ts IS live — verified below — but middleware alone is not trustworthy per kickoff;
   defense-in-depth is required).
7. **pages/api auth:** `getAuth(req)` from `@clerk/nextjs/server` (sync variant; Clerk v6.33.7
   d.ts documents exactly this for `NextApiRequest`/`NextApiResponse` handlers). Rejected
   alternative: `auth()` (App-Router-oriented helper) and raw `verifyToken` plumbing.
8. **proxy.ts status (verified):** Next.js 16.0.0 loads `proxy.ts` as the middleware entry
   (`node_modules/next/dist/lib/constants.js`: `PROXY_FILENAME = 'proxy'`,
   `PROXY_LOCATION_REGEXP = '(?:src/)?proxy'`; no `middleware.ts` exists in the repo). Its
   publicRoutes list does not contain `/user/*`, so `/user/*` is already middleware-protected.
   **Decision: proxy.ts is NOT modified** — explicit `auth()` in the RSC + every action covers
   assumption 6. Rejected alternative: editing publicRoutes (unnecessary) and treating the
   middleware as the gate (not trustworthy).
9. **CobbleList handling:** strip the user gating in place — keep the guest branch (title-row
   `Link` + title + `Chip`) as the ONLY variant; remove `useUser`/`isLoaded`, the delete `Button`,
   and the `deleteCobble` import/wiring from `components/CobbleList.tsx`. Rejected alternatives:
   prop-splitting/mode-prop (couples two different UIs in one file) and a duplicated public
   component (copy-paste drift).
10. **Delete:** `lib/deleteCobble.ts` stays but is hardened (auth + ownership filter, assumption 5).
    No delete UI ships in this phase (user did not ask; the public page loses its delete button
    per the request). Rejected alternatives: adding delete to the user page (not requested) and
    deleting the action entirely (out of scope; it remains the only delete path for later steps).
11. **Server-action set:** `lib/updateCobble.ts` (`renameCobble`, `setCobblePublic`) and
    `lib/userLists.ts` (`createList`, `addCobbleToList` — auto-creates the list doc when the name
    is new, `removeCobbleFromList`). Each: `auth()` → throw when signed out → strict
    `{ _id, userId }` ownership match → `revalidatePath`. Rejected alternative: one file per
    action (5 tiny files / more steps for one logical unit each).
12. **Read helpers are plain TS modules, NOT `"use server"`:** `lib/getUserCobbles.ts` exports
    `getUserCobbles(userId)` and `getUserLists(userId)`, called only by the RSC page with the
    server-resolved userId. Rejected alternative: `"use server"` actions taking `userId` as an
    argument — a client could invoke them with another user's id and read private cobbles.
13. **Public-only filter is strict:** `lib/getCobbles.ts` becomes `find({ isPublic: true })` —
    server-side only; the client never receives non-public docs. Rejected alternative:
    `find({ $or: [{ isPublic: true }, { isPublic: { $exists: false } }] })` — masks the
    un-backfilled state. Transient consequence (accepted): between step 11 and the backfill
    USER-ACTION (step 13), `/cairn` shows only newly-created public cobbles; step 13 is adjacent
    and ⚠️-VERIFY-flagged.
14. **No navigation change.** The user did not ask for a link to `/user/collection`, and no nav
    component exists in the read set. Rejected alternative: adding a nav/link (scope creep).
15. **User list cap:** `getUserCobbles` uses `limit(20)` like the public page (no pagination this
    phase). Rejected alternative: uncapped (scope).
16. **Client-sent user.id is never trusted** (`.plan/cobbles-context.md` §7.4 point 3): userId is
    always resolved server-side (`getAuth(req)` in pages/api, `auth()` in actions/RSC).

## Rules
- Inherit `.plan/CONTEXT-ui.md` conventions: ui component API (`@components/ui`), Tailwind v4
  classes, `motion/react`, commit grammar `step N: <title>` on `feat/user-collection`.
- tsc-delta vs the recorded baseline must be EMPTY after every step; a non-empty delta is BLOCKED.
- Never run `next build` as a gate. Never open/inspect images (no vision).
- One file per step; ≤2 reads per step; completed steps are never edited.
- Quote parenthesized paths in shell; use `git -C` instead of `cd`.

## Step 1 — cobble types: userId/isPublic/lists + ListDoc
- **Goal:** extend the shared cobble types so later steps are type-checked.
- **Reads:** `components/SandEditorLoaded.tsx`
- **Writes:** `components/SandEditorLoaded.tsx`
- **Acceptance:** `Cobble` gains `userId?: string; isPublic?: boolean; lists?: string[]`; a new
  exported `ListDoc = { _id: string; userId: string; name: string }` (post-JSON-copy shape);
  `grep -c "isPublic?" components/SandEditorLoaded.tsx` ≥ 1; tsc delta EMPTY.
- **Verify:** `node_modules/.bin/tsc --noEmit`
- **Type:** IMPLEMENT

## Step 2 — addCobble: server-side userId + isPublic:false
- **Goal:** stamp new cobbles with the authenticated owner and default-private visibility.
- **Reads:** `pages/api/addCobble.js`
- **Writes:** `pages/api/addCobble.js`
- **Acceptance:** `getAuth` imported from `@clerk/nextjs/server`; `const { userId } = getAuth(req)`;
  no userId → `res.status(401)` + return; `insertOne` payload gains `userId` and `isPublic: false`;
  client body is NOT a source of userId; tsc delta EMPTY.
- **Verify:** `node_modules/.bin/tsc --noEmit`
- **Type:** IMPLEMENT

## Step 3 — editCobble: server-side auth + ownership filter
- **Goal:** only the owner (or a legacy un-owned doc) may update a cobble.
- **Reads:** `pages/api/editCobble.js`
- **Writes:** `pages/api/editCobble.js`
- **Acceptance:** `getAuth(req)`; 401 when no userId; `updateOne` filter is
  `{ _id: new ObjectId(id), $or: [{ userId }, { userId: { $exists: false } }] }`;
  `matchedCount === 0` → `res.status(403)`; `$set` still writes only the 5 existing fields
  (isPublic/lists are NOT set here); tsc delta EMPTY.
- **Verify:** `node_modules/.bin/tsc --noEmit`
- **Type:** IMPLEMENT

## Step 4 — deleteCobble: auth() + ownership filter
- **Goal:** harden the existing delete server action (UI wiring removed in step 5).
- **Reads:** `lib/deleteCobble.ts`
- **Writes:** `lib/deleteCobble.ts`
- **Acceptance:** `auth` imported from `@clerk/nextjs/server`; throws when no userId;
  `deleteOne` filter `{ _id: new ObjectId(id), $or: [{ userId }, { userId: { $exists: false } }] }`;
  `revalidatePath('/cairn')` kept; tsc delta EMPTY.
- **Verify:** `node_modules/.bin/tsc --noEmit`
- **Type:** IMPLEMENT

## Step 5 — public page: strip user gating (intermediate all-cobbles state)
- **Goal:** `/cairn` becomes identical for everyone: all cobbles, no login variants, no checks.
- **Reads:** `components/CobbleList.tsx`
- **Writes:** `components/CobbleList.tsx`
- **Acceptance:** `grep -c useUser components/CobbleList.tsx` = 0; `grep -c deleteCobble` = 0;
  the guest branch (title-row `Link` + `h4` + `Chip`) is the only rendered variant; delete `Button`
  gone; `SandPreview` still rendered; tsc delta EMPTY. Data read stays `getCobbles()` (all cobbles
  — the public-only filter is step 11).
- **Verify:** `node_modules/.bin/tsc --noEmit`
- **Type:** IMPLEMENT

## Step 6 — user data reads: getUserCobbles + getUserLists
- **Goal:** plain-TS read helpers scoped by userId for the user page RSC.
- **Reads:** `lib/getCobbles.ts`, `lib/mongodb.ts`
- **Writes:** `lib/getUserCobbles.ts`
- **Acceptance:** NO `"use server"` directive; `getUserCobbles(userId)` →
  `db("cobble").collection("cobbles").find({ userId }).limit(20).toArray()`;
  `getUserLists(userId)` → `db("cobble").collection("lists").find({ userId }).toArray()`;
  same try/catch style as getCobbles; tsc delta EMPTY.
- **Verify:** `node_modules/.bin/tsc --noEmit`
- **Type:** IMPLEMENT

## Step 7 — server actions: renameCobble + setCobblePublic
- **Goal:** owned-cobble metadata mutations with server-side auth + strict ownership.
- **Reads:** `lib/getCobble.ts`, `lib/getCobbles.ts`
- **Writes:** `lib/updateCobble.ts`
- **Acceptance:** `"use server"`; exports `renameCobble(id: string, title: string)` and
  `setCobblePublic(id: string, isPublic: boolean)`; each starts with `const { userId } = await auth()`
  and throws when missing; both `updateOne` on `{ _id: new ObjectId(id), userId }` (strict);
  `revalidatePath('/user/collection')` in both, plus `revalidatePath('/cairn')` in
  `setCobblePublic`; tsc delta EMPTY.
- **Verify:** `node_modules/.bin/tsc --noEmit`
- **Type:** IMPLEMENT

## Step 8 — server actions: createList / addCobbleToList / removeCobbleFromList
- **Goal:** list creation + membership mutations, all auth-gated and ownership-checked.
- **Reads:** `lib/getCobble.ts`, `lib/updateCobble.ts`
- **Writes:** `lib/userLists.ts`
- **Acceptance:** `"use server"`; `createList(name)` inserts `{ userId, name }` into `lists`
  (auth first); `addCobbleToList(id, name)` — auth, strict `{ _id, userId }` ownership on the cobble,
  `$addToSet: { lists: name }`, and ensures a `lists` doc `{ userId, name }` exists (insert when
  missing); `removeCobbleFromList(id, name)` — auth, strict ownership, `$pull: { lists: name }`;
  `revalidatePath('/user/collection')` in all three; tsc delta EMPTY.
- **Verify:** `node_modules/.bin/tsc --noEmit`
- **Type:** IMPLEMENT

## Step 9 — UserCobbleList management UI
- **Goal:** client component where the user renames, toggles public, and assigns cobbles to lists.
- **Reads:** `components/CobbleList.tsx`, `components/SandEditorLoaded.tsx`
- **Writes:** `components/UserCobbleList.tsx`
- **Acceptance:** `"use client"`; props `{ cobbles: CobbleServer[]; lists: string[] }`; per cobble:
  title `Input` + save button → `renameCobble`, public checkbox → `setCobblePublic(id, checked)`,
  list assignment (existing lists selectable, plus a "new list" `Input` → `addCobbleToList` which
  auto-creates), remove-from-list control → `removeCobbleFromList`; mutations wrapped in try/catch
  with `AlertMessage` error state; motion grid reuses CobbleList's container pattern; tsc delta EMPTY.
- **Verify:** `node_modules/.bin/tsc --noEmit`
- **Type:** IMPLEMENT

## Step 10 — user collection page: auth gate + render
- **Goal:** `/user/collection` RSC: signed-in only, shows the user's cobbles with management UI.
- **Reads:** `app/(main)/cairn/page.tsx`, `lib/getUserCobbles.ts`
- **Writes:** `app/(main)/user/collection/page.tsx`
- **Acceptance:** `const { userId } = await auth()`; `if (!userId) redirect('/sign-in')`;
  `getUserCobbles(userId)` + `getUserLists(userId)` JSON deep-copied (cairn pattern); renders
  `<UserCobbleList cobbles={...} lists={...} />`; empty-state `<p>`; tsc delta EMPTY.
- **Verify:** `node_modules/.bin/tsc --noEmit`
- **Type:** IMPLEMENT

## Step 11 — public page: public-only filter (server-side)
- **Goal:** `/cairn` shows only cobbles marked public; non-public docs never reach the client.
- **Reads:** `lib/getCobbles.ts`
- **Writes:** `lib/getCobbles.ts`
- **Acceptance:** query is `find({ isPublic: true }).limit(20)` — filter lives ONLY server-side
  (no client-side filtering anywhere); tsc delta EMPTY. (Transient: empty-ish until step 13 backfill.)
- **Verify:** `node_modules/.bin/tsc --noEmit`
- **Type:** IMPLEMENT

## Step 12 — backfill script: set isPublic:true + assign owner userId on existing cobbles
- **Goal:** one-time migration making all legacy cobbles public AND owned by the operator.
- **Reads:** `lib/mongodb.ts`
- **Writes:** `scripts/backfill-public.js`
- **Acceptance:** standalone Node script; connects via `MONGODB_URI`; takes a required CLI argument
  `process.argv[2]` (the operator's Clerk userId) and exits with an error message if it is not a
  non-empty string;
  `db("cobble").collection("cobbles").updateMany({ userId: { $exists: false } }, { $set: { isPublic: true, userId } })`;
  logs matched/modified counts; idempotent — never overwrites docs that already have a userId;
  tsc delta EMPTY.
- **Verify:** `node_modules/.bin/tsc --noEmit`
- **Type:** IMPLEMENT

## Step 13 — run the backfill against the target database ⚠️-VERIFY (deploy-time)
- **Goal:** legacy cobbles become public and owned by the operator, so the filtered `/cairn`
  (step 11) is not empty and the legacy cobbles appear in the operator's `/user/collection`.
- **Reads:** —
- **Writes:** — (no repo file changes)
- **Acceptance:** USER-ACTION: run `node scripts/backfill-public.js <myClerkUserId>` (the operator's
  own real Clerk user id) against the intended DB and record the logged matched/modified counts;
  `modifiedCount` should equal the pre-existing cobble count. Then verify the legacy cobbles appear
  in the operator's `/user/collection`. The loop pauses here; results are recorded, never faked.
  ⚠️-VERIFY at deploy: confirm the script ran against the production database with a real existing
  Clerk user id, `/cairn` still lists the legacy cobbles, and they show in the owner's collection.
- **Type:** USER-ACTION

## Step 14 — final verification (no writes)
- **Goal:** prove the phase end-state from code + text stats only.
- **Reads:** — (commands only)
- **Writes:** —
- **Acceptance:** tsc delta vs baseline EMPTY; `grep -n "isPublic: true" lib/getCobbles.ts` = 1 hit;
  `grep -c "getAuth" pages/api/addCobble.js pages/api/editCobble.js` ≥ 1 each;
  `grep -c "auth()" lib/updateCobble.ts lib/userLists.ts lib/deleteCobble.ts` ≥ 1 each;
  `grep -c useUser components/CobbleList.tsx` = 0; `app/(main)/user/collection/page.tsx` contains
  `redirect('/sign-in')`; `git log --oneline aa0054f..HEAD` shows one commit per step 1–12;
  `git diff --stat aa0054f..HEAD` touches only the plan's files (no `app/embed/**`, no `presets/**`,
  no `constants/**`); no `next build` was run.
- **Type:** RESEARCH

## Cross-step notes
- Auth APIs: pages/api routes use `getAuth(req)` (sync; Clerk v6 d.ts example is exactly a
  `NextApiRequest` handler). `"use server"` actions and RSC pages use `await auth()`.
- `ListDoc._id` is typed `string` because every consumer JSON deep-copies (cairn pattern);
  `getUserLists` returns raw docs and the RSC page converts.
- Client components import server actions directly from `lib/` (Next serializes the reference) —
  same pattern as `CobbleList` importing `deleteCobble`.
- `addCobbleToList` auto-creating the list doc keeps the UI to one control ("assign to list,
  creating it if needed") and stays ownership-safe (the `lists` doc is always created with the
  authenticated userId).
- If a step's tsc delta is non-empty: fix within the step or BLOCKED — never tolerate.