# CONTEXT — Cobbles UI migration (feat/update)

Personal Next.js 16 + Sandpack code-editor site ("Cobbles"), App Router, two route groups: `app/(main)/` (ClerkProvider in `layout.tsx`) and `app/embed/` (embed preview). HeroUI/NextUI are gone; custom components live in `components/ui/` (Button, Card, Chip, Dropdown, Input).

## Architectural decisions (owner, 2026-12-01 + 2026-12-02 — binding)

1. **Scope = UI + tiny enablers.** Enablers: broken `@heroui/react` import in `components/SandEditorLoaded.tsx` → `./ui` **with call-site migration to the simplified API**; `Globals.d.ts` declarations for `*.p.jsx` / `*.p.tsx` + `tsconfig.json` exclusion of `presets/**`; `next.config.ts` → typed `export default`; `proxyy.ts` → `proxy.ts` rename (Clerk logic unchanged — **owner decision 2026-12-02: kept as a step**); delete accidental `tsconfig copy.json`; remove the unused `reactTs` import + `console.log('here: ', reactTs)` from `app/(main)/layout.tsx` and the same unused import from `app/embed/layout.tsx`; fix extensionless `.p` imports in `presets/react-ts/index.ts` (`App.p` → `App.p.tsx`, `index.p` → `index.p.tsx`) and check `presets/react/index.ts` for consistency.
2. **Tailwind = v4-native (no `@config`).** Delete `tailwind.config.js`; encode its intent in `app/(main)/globals.css` via `@theme` (`--breakpoint-xs: 420px`, `--breakpoint-sm: 540px`, `--breakpoint-md: 768px`, `--breakpoint-lg: 1024px`, `--radius-2xl: 14px`, `--blur-sm: 3px`) + `@custom-variant` (class-based dark via `@custom-variant dark (&:where(.dark, .dark *))`). `xs:`/`sm:`/`md:`/`lg:` classes must keep working.
3. **Motion = `motion/react`.** Swap every `framer-motion` import (AlertMessage, CobbleList, ResizablePanel, SandEditorLoaded, TitleCursor) → `motion/react`; remove `framer-motion` from package.json (keep `motion` ^12.23.24). Do NOT touch `framer-motion` strings inside `constants/presetFiles.ts` / `constants/presets.ts` — they are embedded starter-file content, not imports. **One file per step (E1–E5).**
4. **Dropdown = one consolidated file.** Rewrite `components/ui/Dropdown.tsx` (title small label + selected display + outside-click close + Escape close + options list + aria roles). DELETE `components/ui/Dropdown_d.tsx` (debug duplicate — rendered `displayText` for every option). `components/PresetDropdown.tsx` wires the selected display (controlled `selected` prop).
5. **Components = one simplified, consistent API (owner decision 2026-12-02 — supersedes "keep existing prop shapes", superseded for Button by the 3-color answer).** Every interactive component: `children?`, `className?: string` (optional, default `''`), **state handled by CSS** (hover/active/focus/disabled). No color/size/radius/variant props except **Button's 3 colors**:
   - **Button** — `children?`, `className?`, `color?: 'primary' | 'default' | 'danger'` (default `'default'`), `disabled?`, `onClick?`
   - **Card** — `children?`, `className?`
   - **Chip** — `children?`, `className?`
   - **Input** — `value`, `onChange: (newValue: string) => void`, `placeholder`, `disabled?`, `endContent?`
   - **Dropdown** — `title`, `options`, `selected`, `onSelect(option)` — controlled selection; trigger display = selected name or title
   - `.chip` / `.input` / `.dropdown` / `.button` real styles live in `app/(main)/globals.css`
   - `interface Option { id: number; name: string | number }` is preserved in `ui/Dropdown.tsx`

## Naming / API conventions

- Canonical public import: `@components/ui` (`components/ui/index.tsx`) or relative `./ui`. Do not import ui files by direct path.
- Tailwind classes for layout; custom `.chip` / `.input` / `.button` / `.dropdown` styles in `globals.css`.
- `.p.tsx` files are Turbopack raw-loaded preset payloads (not app code) — excluded from the type-check program.
- Commit-per-step: each step commits on `feat/update` as `"step N: <title>"`.

## Baseline + diff acceptance protocol (owner decision 2026-12-02)

Step 1 captures the baseline: `node_modules/.bin/tsc --noEmit` output + baseline grep counts + `git status --porcelain` (working tree on `feat/update` at HEAD `294c4e3`). Every later step reports a `tsc --noEmit` delta vs the baseline — the **delta must be empty** (no new errors). Known out-of-scope baseline failures (embed route's missing `./globals.css` import, etc.) are tolerated identically at every step and recorded once at Step 1. Steps that change a file's public shape migrate **all** its call sites in the same step so the delta closes empty. A non-baseline delta is BLOCKED, not tolerated. `grep`-based acceptance per step remains in addition.

## Gotchas — don't touch

- Do NOT fix the embed route (`app/embed/layout.tsx`'s missing `./globals.css` import, `app/embed/[id]/page.tsx`, embed/auth wiring). It is broken by design; do NOT add clerk/auth there; do NOT touch `pages/api/`.
- Do NOT touch `presets/**` beyond `presets/react-ts/index.ts` and `presets/react/index.ts` (extensions only).
- Do NOT touch `constants/presetFiles.ts` or `constants/presets.ts` (legacy registry; their `framer-motion` strings are starter-file content).
- Do NOT rename the `.p.*` preset payload files; do NOT introduce `*.p.js` declarations — only `*.p.html`, `*.pcss`, `*.p.json`, `*.p.jsx`, `*.p.tsx` are declared.
- Do NOT add `next build` as a gate — it fails by design against the broken embed route. Verify with `grep` / `tsc --noEmit` diff / `git status`.
- `app/(main)/template.tsx` / `TransitionLink.tsx`: the page transition is **revived** (Step 9) — `transition-property: opacity, filter` moves onto `#container` (the element `.page-transition` is added to); `.page-transition` keeps `opacity: 0; filter: blur(12px)` only; the dead `.container` rule is deleted. Nothing else about navigation changes.
- The final tsc may report the missing `./globals.css` import in the embed layout — that is expected out-of-scope noise, NOT a regression.
- Working tree is on `main` at session start — `feat/update` must be checked out before edits. Never commit on `main`.
- `@heroui/react` and `framer-motion` are gone from package.json — `grep` for them across `components/`, `app/`, `package.json` before and after.
- `sandbox` shell hazards: `app/(main)/**` and `app/embed/**` contain literal `(main)` in paths — quote every parenthesized path in shell commands; use `git -C` rather than `cd`.

## Docs updates + visual checklist (owner decision 2026-12-02: YES)

After the final gate (Step 20), update `.plan/cobbles-context.md` §20: mark each fixed gap done with the commit hash (`git log --oneline`), refresh the §20.1 snapshot (HEAD moves to the final hash), §20.4 (what's NOT done), §20.5 (suggested order → final status), and record the final-gate + grep results. Then run the manual visual checklist (owner-only, no automated check): page transition actually animates (`#container` fades/blurs over 250ms on nav click) · dropdown opens/closes via trigger + Escape + outside-click · selected preset name shows in the trigger (editor) · cairn grid 1→2→3→4 columns · editor loads with simplified Button/Input styles · `button:disabled` + `:focus-visible` state visible · `.chip` pill renders · dark theme intact.

## Preset-switch preview refresh (2026-12-05)
- `SandpackProvider` remounts on preset switch via `key={preset}` in `components/SandEditor.tsx` and `components/SandEditorLoaded.tsx` (fresh client + iframe, matching the environment-change mechanism). SandEditorLoaded now reads provider metadata (`customSetup` deps/devDeps/entry/environment + `externalResources`) from the SELECTED preset (`presets[preset]`), not the saved `cobble.preset`; `files` stays `cobble.files`.
- Accepted tradeoff: code-editor undo state + SandLayout state (title, newFileName, resizeValue) reset on preset switch ("start with this starter bundle" action).

## User-collection phase (PLAN-ui.md, 2026-12-23)

Binding decisions for the user-collection phase (plan: `.plan/PLAN-ui.md`, branch `feat/user-collection` @ `aa0054f`). This section is append-only context for the phase; the plan itself is the step source of truth.

1. **Route placement:** the user collection page lives at `app/(main)/user/collection/page.tsx` (route `/user/collection`) — INSIDE the `(main)` group so it inherits `app/(main)/layout.tsx` (`ClerkProvider`, `html`/`body`, `globals.css`, Inter font, page-transition template). There is NO `app/layout.tsx`, so the user's example location `app/user/collection.tsx` (outside the group) would have no root layout and no Clerk wiring. The public page stays at `/cairn` (owner decision — no rename, no redirect).
2. **Data model:** cobble docs gain `userId?: string` (Clerk user id, set server-side at insert; legacy docs have NO userId), `isPublic?: boolean`, `lists?: string[]` (list NAMES, not id references — no join needed; lists are per-user and never rendered publicly). New collection `lists`: `{ _id, userId, name }`.
3. **isPublic default:** new cobbles are `isPublic: false` (private) — set in `pages/api/addCobble.js`. Existing cobbles are backfilled to `isPublic: true` via `scripts/backfill-public.js` (one-time; ⚠️-VERIFY deploy-time USER-ACTION). Backfill assigns NO owner — legacy cobbles appear on the public page only, never in a user collection (known limitation; owner-assignment/migration is out of scope).
4. **Server-side auth is mandatory everywhere:** `getAuth(req)` from `@clerk/nextjs/server` in the `pages/api` routes (Clerk v6.33.7 documents this exact pattern for `NextApiRequest` handlers); `await auth()` in every `"use server"` action and in the user-page RSC (`redirect('/sign-in')` when signed out). Client-sent `user.id` is never trusted. Ownership matching: legacy write paths (`editCobble`, `deleteCobble`) use `{ _id, $or: [{ userId }, { userId: { $exists: false } }] }` so un-owned legacy docs keep working; the new user-page actions use strict `{ _id, userId }`. Read helpers `lib/getUserCobbles.ts` are plain modules (NOT `"use server"`) so a client cannot pass a spoofed userId.
5. **proxy.ts middleware status (verified 2026-12-23):** Next.js 16.0.0 DOES load `proxy.ts` as the middleware entry (`node_modules/next/dist/lib/constants.js`: `PROXY_FILENAME = 'proxy'`; no `middleware.ts` exists in the repo). `/user/*` is not in its publicRoutes, so it is middleware-protected — but the middleware is NOT the gate for this phase (defense-in-depth per plan assumption 6); proxy.ts is not modified.
6. **Scoped exception to the don't-touch list:** this phase MAY touch `pages/api/addCobble.js`, `pages/api/editCobble.js`, and `lib/` server actions to add userId/isPublic/list handling with server-side auth — the "do NOT touch pages/api/" gotcha above is lifted for these files only. Everything else (embed, presets, constants) stays untouched.
7. **Public page behavior:** step 5 strips all `useUser` gating from `components/CobbleList.tsx` (intermediate state: everyone sees ALL cobbles, no login variants); step 11 then switches `lib/getCobbles.ts` to `find({ isPublic: true })` — the filter is server-side only, the client never receives non-public docs. Between steps 11 and the backfill, `/cairn` shows only new public cobbles (accepted transient).
8. **Commit policy:** per-step commits on `feat/user-collection` as `step N: <title>` (starting after `aa0054f`); checkpoint after every step; commit-ledger progress mode (resume = first step whose work is not yet committed). Baseline tsc (5 preset residuals, exit 1) recorded in PLAN-ui.md — every step's `tsc --noEmit` delta must be EMPTY. No `next build` as a gate.
- Revision (2026-12-23, owner decision): the backfill ALSO assigns ownership — operator supplies their Clerk userId at run time (required script argument); all existing cobbles (matched by `userId: { $exists: false }`) get `{ isPublic: true, userId }`. Legacy cobbles DO appear in the owner's `/user/collection` after backfill; the assumption-(5) legacy `$or` filter is unchanged.
- Step 1 (2026-12-23): the shared cobble types live in `components/SandEditorLoaded.tsx` — `Cobble` gained optional `userId?`/`isPublic?`/`lists?` (optional ⇒ legacy docs + existing literals stay type-compatible), and the new `ListDoc = { _id: string; userId: string; name: string }` is exported there. Later steps needing `ListDoc` import it from `@components/SandEditorLoaded` (NOT a new types file).
- Step 2 (2026-12-23): `pages/api/addCobble.js` decisions — 401 is a bare `res.status(401); return;` (no JSON body); the auth check sits INSIDE the existing try/catch, before any DB access; `req.body` destructuring keeps only the 5 original fields, so a client-sent `userId` is structurally ignored (never read); the insert payload leads with the server-resolved `userId` and ends with `isPublic: false`; success path still `res.json(insertResult)` and the original `throw new Error(e).message` catch style is unchanged.
- Step 4 (2026-12-23): `lib/deleteCobble.ts` hardened — `await auth()` check sits BEFORE the existing try/catch (so the "Not authenticated" Error is not swallowed/re-wrapped by the catch's `throw new Error(e as string)`); ownership filter per assumption 5; export signature/behavior otherwise unchanged.
- Step 6 (2026-12-23): `lib/getUserCobbles.ts` is a PLAIN module (NO "use server" — a client-sent userId would be spoofable; the RSC page calls it server-side). Named exports (not default) since it holds two functions; same clientPromise import + try/catch style as getCobbles.ts. getUserCobbles = find({userId}).limit(20).toArray(); getUserLists = find({userId}).toArray() on collection "lists".
