# HANDOFF — Cobbles embed player

## What

Public, iframe-embeddable embed player at `/embed/[id]` — one full-screen cobble per URL,
no chrome/buttons except Sandpack's refresh overlay icon. Scope: `app/embed/**` +
`proxy.ts` + `components/SandPreview.tsx` + one `components/CobbleList.tsx` call-site fix.

## Status — DONE (branch `feat/update-embed`)

- Step 1 — DONE (`8dd44a1`): new minimal `app/embed/globals.css`; `@vercel/analytics` removed from embed layout.
- Step 2 — DONE (`eb533bc`): `/embed/:id` added to Clerk `isPublicRoute` in `proxy.ts`.
- Step 3 — DONE (`545102b`): `SandPreview` — `embed?: boolean` prop, null-safe preset lookup (`presets[cobble.preset] ?? presets.react`), embed branch = full-viewport no-chrome wrapper + `showRefreshButton={true}` / `showRestartButton={false}` / `showOpenInCodeSandbox={false}`; gallery path unchanged; `disabled` dropped; `CobbleList.tsx` call site fixed.
- Step 4 — DONE (`5a4d4fb`): embed page — `notFound()` guard before JSON round-trip; `<SandPreview cobble={cobble} embed />`.
- Step 5 — DONE: final sweep PASS (tsc delta 0 = 5 baseline presets errors only; every grep gate exits 0/1 as specified; all 4 commits on `feat/update-embed`).
- Step 6 — DONE (`b332a13` / `59a5b7a`): embed fills the page — `height: '100%'` on embed-branch `SandpackLayout` inline style + `style={{ height: '100%' }}` on `SandpackPreview` (forwarded to the stack child div); gallery path byte-identical; iframe 2000px cap kept. tsc delta 0 (5 baseline presets errors).

Owner-verified live 2026-12-04 — embed works and fills the page.

## NEXT — none

Runtime verification — DONE (owner-confirmed 2026-12-04). The gallery/main app is UNTOUCHED
(only the SandPreview gallery call site changed, by one line).
Known behavior (unchanged): `getCobble` throws on DB errors → embed page returns 500
(no notFound); a miss → `notFound()` (404).

## Gotchas

- Branch is `feat/update-embed` @ `59a5b7a` (from `feat/update`, not pushed). `.plan/HANDOFF.md` and `.plan/cobbles-context.md` carry uncommitted UI-migration modifications — deliberately left unstaged; do NOT commit them with embed-work commits.
- The embed route is a separate root layout (no ClerkProvider); public access is enforced ONLY via the `proxy.ts` matcher — do not remove `/embed/:id` from `isPublicRoute`.
- SandPreview is shared with the (main) gallery — non-embed path must stay byte-identical (showRefreshButton={false}, no `showRestartButton`).
- Do not re-add `@vercel/analytics` to the embed layout (intentional).
- Empty `<head>` in embed layout is intentional (no chrome). Original hero styling was left OUT of `app/embed/globals.css`.
