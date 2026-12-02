# HANDOFF — cobbles context.md build
Session bridge (loop v2). Source of truth: PLAN.md (steps, notes, retry strategy).

## What
Build `context.md`: a verified, read-only documentation of the cobbles app
(Next.js 14 App Router + legacy pages API, MongoDB, Clerk, Sandpack, NextUI),
built as parts in `.context-parts/`, assembled at the end (step 15).
Read-only on source; no secrets (env var names only); one subagent at a time;
after each return: verify the part file, then update PLAN.md before anything else.

## DONE (ALL 15 STEPS)
Parts: 00, 01, 13, 04, 05, 06a, 06b, 07, 08, 09, 10, 11, 12a, 12b, 12c,
14-conventions, 15-build, 16-excerpts, 17-recipes, 18-gotchas-open-questions (20 files).
Step 14 retry (2026-11-28) succeeded with cheaper reads: §18 = 46 gotcha rows,
§19 = 12 open questions. Verbatim fix pass (06b/08/07/04/05) done + verified.
Step 15 (2026-11-28): final artifact assembled — 3044 lines, sections 1–19 in
order. Verification: 0 INCOMPLETE markers, 0 absolute paths, 0 secrets, 00
excluded (only cross-refs remain).
⚠️ Artifact is `cobbles-context.md` — NOT `context.md`. The filesystem is
case-insensitive: writing `context.md` clobbered this loop's `CONTEXT.md`
once (restored). Never create a lowercase context.md in this dir.
Post-assembly (2026-11-29): owner answers recorded in §19 (11/12 resolved; #10
open, rephrased); owner notes on §18 rows 4/8/10/13/16/37 (both files).
Post-assembly (2026-12-01): §19 #10 RESOLVED — verified directly against the
installed `@codesandbox/sandpack-react` 2.20.0 dist: preset-switch data loss is
(a) library `files`-prop sync (`useFiles` state overwrite L2078 +
`useClient` `updateSandbox` push; `SandpackProvider` L339, no `key` prop), not
remount. §19 now 12/12 resolved in both the part and the artifact.

## NEXT
Nothing — project complete. cobbles-context.md is the final artifact.
Optional follow-ups (only if the user asks): run an actual `npm ci` +
`next build` to confirm the drift-fail claim, or start executing the migration
plans in parts 05 (app/api) / 07.4 (ownership) — note ownership is not needed
(single-user site, owner decision).

## REMAINING
None.

## Key gotchas (top of §18; full table in context.md §18)
- node_modules drift (@heroui 2.4.x on disk vs @nextui-org in lockfile) → build from checkout expected to fail (refs 10).
- addCobble/editCobble: no auth/ownership; addCobble stores no user id; editCobble $set clobbers all fields.
- getCobbles: no sort → cairn shows oldest 20, rest unreachable. No indexes. No timestamps.
- Dead island layoutWorkaround→ClientLayout→FrozenRouter←PageTransition.
- `.container` CSS rule dead → page-transition fade instant.
- Loader.tsx is LIVE (do NOT flag dead). Guests have no sign-in entry point.
- No tests, no CI, Node unpinned; 3 of 4 hooks lack "use client".
- Types live in client component SandEditorLoaded.tsx (code smell).

## BLOCKED
None.
