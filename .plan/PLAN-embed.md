# PLAN: Cobbles embed player

> Model budget: ~5 steps. Each step touches at most 1–2 files and 1 logical unit
> (one function, one component, one file-fix).
> Context rule: each step may read **only** the files listed under "Reads".

Baseline (measured 2026-12-02, `node_modules/.bin/tsc --noEmit`): 5 pre-existing
errors, all under `presets/**` (`presets/react-ts/files/App.p.tsx` — TS2503 JSX
namespace; `presets/react-ts/files/index.p.tsx` — TS2307 missing `./App`, TS2345
HTMLElement→Container; `presets/react-ts/index.ts` and `presets/react/index.ts` —
TS1192 no default export). Acceptance throughout: **delta = 0 new errors** vs this
baseline (still exactly those 5, nothing else).

Status legend: `TODO` / `IN_PROGRESS` / `DONE` / `BLOCKED`

## Assumptions (owner review before approval)

- **globals.css:** the embed layout must get a **new minimal** `app/embed/globals.css`
  (`@import 'tailwindcss'` + `@custom-variant dark` + body bg/color) — not a reuse of
  the (main) file, which carries hero/button-shadow rules that must not leak into a
  full-screen iframe viewer. Owner may instead flip this to a relative reuse import.
- **Embed component:** extend the existing `components/SandPreview.tsx` with a new
  `embed?: boolean` prop (single shared component, own full-screen/no-chrome wrapper,
  gallery behavior unchanged) instead of adding a new `EmbedPreview.tsx`. Alternative
  (separate component) deferred to owner.
- **Analytics:** remove `@vercel/analytics` from `app/embed/layout.tsx` (public,
  iframe-embedded viewer — avoids external beacon in every host page). Keep Inter
  font, `dark` class, `h-full` html/body structure unchanged; empty `<head>` retained.
- **Refresh button:** the owner-approved "one minimal refresh button" =
  SandpackPreview's small overlay refresh icon (top-right corner of the preview
  iframe container), shown only in `embed` mode; `showOpenInCodeSandbox={false}`
  and `showRestartButton={false}` everywhere (restart is only meaningful for
  environment:'node' templates anyway).
- **Scope:** touch only `app/embed/**` + `proxy.ts` + `components/SandPreview.tsx` +
  one one-line gallery call-site fix in `components/CobbleList.tsx`. No `app/(main)/**`,
  no `presets/**`, `constants/**`, `pages/api/**`, `.env.local`, `.plan/*` (except this
  file), and no `next.config.ts` headers (owner decision d). getCobble keeps current
  behavior (throws on DB error); embed page handles a miss via notFound().

## Step 1 — Fix the embed root layout + globals.css
- **Goal:** make `app/embed/layout.tsx` buildable and minimal — new minimal
  `app/embed/globals.css` (the imported file that does not exist) and drop the
  `@vercel/analytics` dependency from the embed.
- **Reads:** `app/embed/layout.tsx`
- **Writes:** `app/embed/globals.css` (new), `app/embed/layout.tsx` (edit)
- **Acceptance:** `app/embed/globals.css` exists and contains `@import 'tailwindcss'`;
  `grep -r -F '@vercel/analytics' app/embed/` exits 1; `node_modules/.bin/tsc --noEmit`
  shows the 5 baseline errors (delta 0).
- **Status:** DONE
- **Summary:** Minimal globals.css added (tailwind import, dark variant, body bg/color); analytics removed. Commit 8dd44a1; tsc delta 0 (5 baseline presets errors).

## Step 2 — Add /embed/:id to the Clerk public-route matcher
- **Goal:** make `/embed/[id]` public so the iframe view needs no sign-in (owner decision b).
- **Reads:** `proxy.ts`
- **Writes:** `proxy.ts` (add `'/embed/:id'` to `isPublicRoute`; no other changes)
- **Acceptance:** `grep -F "'/embed/:id'" proxy.ts` exits 0; `git status --porcelain`
  shows only the expected changed files; tsc delta 0.
- **Status:** DONE
- **Summary:** Added `'/embed/:id'` to `isPublicRoute` (one line, no other changes). Commit eb533bc; tsc delta 0 (5 baseline presets errors).

## Step 3 — SandPreview: `embed` mode + null-safe preset + drop unused `disabled`
- **Goal:** give the shared SandPreview an opt-in `embed` mode — `showRefreshButton={embed}`,
  `showOpenInCodeSandbox={false}`, `showRestartButton={false}`, full-viewport/no-chrome
  wrapper — and make the preset lookup null-safe (fallback to `presets.react`), then
  repair the gallery call site that passed the now-removed `disabled` prop.
- **Reads:** `components/SandPreview.tsx`, `constants/presets.ts`
- **Writes:** `components/SandPreview.tsx`, `components/CobbleList.tsx` (drop
  `disabled={true}` from its `<SandPreview .../>` invocation — the only optional
  prop in the codebase whose call site still passes it)
- **Acceptance:** `grep -F 'disabled' components/SandPreview.tsx` and
  `components/CobbleList.tsx` exit 1; `constants/presets.ts` confirms the registry key(s)
  used by the fallback (`react`, `react-ts`); tsc **will show one intermediate error**
  in `app/embed/[id]/page.tsx` (it still passes `disabled={false}`) — expected until
  Step 4; do not "fix" by editing the embed page here.
- **Status:** DONE
- **Summary:** Embed mode added; gallery path byte-for-byte behavior-identical (no refresh/restart, current wrapper); embed path = full-viewport no-chrome (`div.h-full.w-full` + provider `height: '100%'`, `showRefreshButton={true}`, `showRestartButton={false}`). Null-safe lookup `presets[cobble.preset] ?? presets.react`; gallery drops `disabled={true}`. Commit 545102b; tsc = 1 expected intermediate embed-page error (still `disabled={false}`) + 5 baseline presets errors.

## Step 4 — Embed page: not-found guard + embed wiring
- **Goal:** the embed page must behave like the (main) editor page on a miss —
  `notFound()` when `getCobble` finds nothing — and wire the preview via the new
  `embed` prop (also removes the stale `disabled={false}`).
- **Reads:** `app/embed/[id]/page.tsx`, `app/(main)/editor/[id]/page.tsx` (sibling
  pattern for the guard)
- **Writes:** `app/embed/[id]/page.tsx`
- **Acceptance:** `grep -F 'notFound()' app/embed/[id]/page.tsx` exits 0;
  `grep -F 'disabled={false}' app/embed/[id]/page.tsx` exits 1;
  `grep -F 'embed' app/embed/[id]/page.tsx` exits 0 (`<SandPreview ... embed ... />`);
  `node_modules/.bin/tsc --noEmit` reports exactly the 5 baseline presets errors
  (delta 0); `git status --porcelain` lists only: `app/embed/globals.css`,
  `app/embed/layout.tsx`, `proxy.ts`, `components/SandPreview.tsx`,
  `components/CobbleList.tsx`, `app/embed/[id]/page.tsx`.
- **Status:** DONE
- **Summary:** `notFound()` guard added (same pattern as (main) editor page); `disabled={false}` removed; `<SandPreview cobble={cobble} embed />` (boolean shorthand). Commit 5a4d4fb; tsc delta 0 (5 baseline presets errors).

## Step 5 — Final verification sweep
- **Goal:** independently re-verify the whole plan end to end (not just the last step).
- **Reads:** `.plan/PLAN-embed.md` (as written)
- **Writes:** none
- **Acceptance:** `node_modules/.bin/tsc --noEmit` delta 0 vs baseline (5 presets
  errors); the grep gates from Steps 1–4 all exit 0/1 as expected; `git status --porcelain`
  lists exactly the 6 expected files; spot-check `app/embed/layout.tsx` has no
  `@vercel/analytics` and no `<SandpackPreview>` chrome.
- **Status:** DONE
- **Summary:** Final sweep PASS — tsc delta 0 (5 baseline presets errors); Steps 1–4 grep gates exit 0/1 as expected; `git status` holds only the 2 pre-existing bridge files + 2 untracked plan files; all 6 touched files committed (`8dd44a1` / `eb533bc` / `545102b` / `5a4d4fb`); layout and embed page spot-checks clean. Verified 2026-12-02.

## Cross-step notes
- Decisions made mid-run (API shapes, naming, constraints) go here so later steps
  can read them without re-asking.
- `SandpackPreview` props (verified in the dependency, not by runtime test):
  `showRefreshButton` (default true), `showOpenInCodeSandbox` (default true),
  `showRestartButton` (default true, only for environment:'node'), `actionsChildren`.
- The embed layout is a separate root layout (sibling of app/(main)/ under app/);
  it has no ClerkProvider — public route is enforced only by the `proxy.ts` matcher.

<!-- End of file -->

## Step 6 — Embed fills the viewport height
- **Goal:** make the embed preview fill the whole viewport (not a ~300px block).
- **Reads:** `components/SandPreview.tsx`
- **Writes:** `components/SandPreview.tsx`
- **Acceptance:** `node_modules/.bin/tsc --noEmit` shows only the 5 baseline presets errors; `git diff` shows only this file (embed branch); `grep -F "height: '100%'" components/SandPreview.tsx` exits 0.
- **Status:** DONE
- **Summary:** Added `height: '100%'` to the embed-branch `SandpackLayout` inline style and `style={{ height: '100%' }}` to `SandpackPreview` (forwarded to the stack child div); iframe inner container already fills. Gallery path untouched. tsc delta 0 (5 baseline presets errors). Commit `b332a13` (docs commit `59a5b7a`). Owner-verified live 2026-12-04.
