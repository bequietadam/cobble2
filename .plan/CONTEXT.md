# CONTEXT — Cobbles: delta since `.plan/cobbles-context.md` §20
Delta document. Baseline = `.plan/cobbles-context.md` (§1–19: pre-migration app on `main`;
§20: UI-migration state at the anchor, HEAD `4e0d716`, 2026-12-02). Read that first — this doc
covers ONLY what happened after the anchor, never repeating §1–20. Written 2026-12-06
(Europe/Madrid); every hash/date/count verified against the repo at write time (git log/show/
rev-parse/for-each-ref, tsc, dir listings). Repo: `cobble2/` — Next.js 16 + Sandpack editor site.

## 1. Current state (verified 2026-12-06)
- Branch **`release/update`** @ **`f6f0eda`** (`f6f0eda5259a5b846fbca92618488ebc5e6070d8`,
  2026-12-05 17:04 +0100) — re-read with `git rev-parse` at write time. Same commit as
  `feat/update-sandpack`; `release/update` was created from HEAD 2026-12-05 21:55 (reflog).
- Working tree NOT clean: ` D .plan/CONTEXT.md` (this file is its replacement) and `?? .plan/CONTEXT-ui.md` (untracked; byte-identical to `HEAD:.plan/CONTEXT.md` — diffed); all other tracked files clean. Earlier rename/refresh attempts left dangling (`ed07bc9`, `0c02089` — NOT ancestors of HEAD; ignore).
- Branches alive since the anchor (all local; nothing post-anchor pushed — `origin/feat/update`
  still at pre-anchor `c1f44bf`): `feat/update` @ `adc9591` (contained in HEAD) ·
  `feat/update-embed` @ `a55a8e2` (merged via `ae77d30`) · `feat/update-sandpack` @ `f6f0eda` ·
  `release/update` @ `f6f0eda`. **`feat/update-presets` does NOT exist** (planning only — §4).
- Gate: `node_modules/.bin/tsc --noEmit` shows exactly the 5 known baseline presets residuals
  (re-verified 2026-12-06). No build has ever been run (§20.3.4); acceptance stays
  tsc-delta-empty + grep/file checks, never `next build`.
- Post-anchor micro-fix already carried by §20.3.3-18: `adc9591` (2026-12-02 18:46) — `notFound()` guard in `app/(main)/editor/[id]/page.tsx` (listed only: postdates the anchor).

## 2. Work done since the anchor
### 2a. Embed player — branch `feat/update-embed` (from `feat/update` @ `adc9591`) — DONE
Public iframe-embeddable player at `/embed/[id]`; owner-verified live 2026-12-04.
- `8dd44a1` 2026-12-02 20:36 — step 1: new minimal `app/embed/globals.css`; `@vercel/analytics` dropped from embed layout
- `eb533bc` 2026-12-02 20:48 — step 2: `'/embed/:id'` added to `proxy.ts` `isPublicRoute`
- `545102b` 2026-12-02 21:16 — step 3: `SandPreview` `embed?: boolean` mode (null-safe `presets[...] ?? presets.react`; refresh-only chrome); `CobbleList` drops `disabled={true}`
- `5a4d4fb` 2026-12-02 21:55 — step 4: embed page `notFound()` guard + `<SandPreview cobble embed />`; step 5 final sweep PASS same day (no commit; recorded in `PLAN-embed.md`)
- `a85630e` 2026-12-03 23:47 — docs: consolidate plan artifacts onto the embed branch (adds CONTEXT-/HANDOFF-/PLAN-embed, PLAN-/CONTEXT-presets, PLAN-sandpack; refreshes §20.3.3-18 — the only post-anchor edit to `cobbles-context.md`)
- `b332a13` 2026-12-04 21:08 (+ docs `59a5b7a`) — step 6: embed fills viewport (`height:'100%'` on embed-branch `SandpackLayout` + `SandpackPreview`; gallery byte-identical)
- `a55a8e2` 2026-12-04 21:44 — docs: embed runtime verification recorded (branch tip)

### 2b. Sandpack customSetup migration — branch `feat/update-sandpack` (from `feat/update-embed` @ `a85630e`) — DONE
Preset metadata moved out of baked `/package.json` strings into `customSetup`; owner-verified
2026-12-04 via the step-6 manual sanity run (save/edit/open/delete/gallery/embed/preset-change; no code commit).
- `33c76cd` 2026-12-04 00:11 — step 1: real dependency maps for all 11 active presets in `constants/presets.ts` (react/react-dom pinned ^18.0.0 — verified; devDeps for -ts family + typescript)
- `154ee41` 2026-12-04 00:41 — step 2: `/package.json` stripped from all 11 bundles in `constants/presetFiles.ts` (−154 lines)
- `a1484fe` 2026-12-04 01:12 — step 3: `customSetup` wired in both editor providers (`SandEditor`, `SandEditorLoaded`)
- `f97c7c2` 2026-12-04 01:44 — step 4: `customSetup` wired in `SandPreview` (both branches, `?? presets.react` guard); `e6077ff` 14:37 — docs: `HANDOFF-sandpack.md` added
- `1a73cf4` + `9d1b274` 2026-12-04 14:58/15:09 — step 5: `entry?: string` on the Presets type; explicit entry on the 8 react-family presets; entry threaded through all 4 customSetup blocks
- `6a39f0b` 2026-12-04 18:49 — fix: extract preset name from dropdown `Option` before `setPreset`
- `ae77d30` 2026-12-04 22:05 — merge `feat/update-embed` (`a55a8e2`, embed height fix) into `feat/update-sandpack`; `f07a945` 22:59 — handoff refresh
- `afeaa7d` + `2240a51` 2026-12-05 01:18/01:45 — plan: step 7 added (template→environment; comment-out-not-delete rule)
- `6f83b1e` 2026-12-05 02:00 — step 7 (code): `template:` lines commented out in `presets.ts` (type line + import kept); explicit `environment` on all 11 active presets; `entry` added to p5.js/typescript/html-css-js; `active:true` on filesTypescript `/index.ts` + filesHtmlCssJs `/index.js`; `template=` removed from the 4 provider sites
- `95cc8a6` + `a5d729d` + `4080cee` 2026-12-05 02:01/02:02/02:29 — docs: step 7 DONE, handoff refresh, clean tree at `4080cee`

### 2c. Preset-switch preview refresh — `feat/update-sandpack`, 2026-12-05 — DONE (no plan/handoff doc)
- `1bfc893` 2026-12-05 16:36 — `SandpackProvider` remounts on preset switch via `key={preset}` (`SandEditor` + `SandEditorLoaded`); `SandEditorLoaded` reads `customSetup` deps/devDeps/entry/environment + `externalResources` from the SELECTED preset (`presets[preset]`), not the saved `cobble.preset`; `files` stays `cobble.files`.
- `f6f0eda` 2026-12-05 17:04 — docs: "Preset-switch preview refresh" section appended to then-`.plan/CONTEXT.md` (now `.plan/CONTEXT-ui.md`). Tradeoff acceptance (undo + SandLayout state reset on switch) recorded only there — owner sign-off unverified.

### 2d. Preset folder migration — PLANNED ONLY, NOT STARTED
`PLAN-presets.md` (~24 steps, every step TODO) + `CONTEXT-presets.md` committed in `a85630e`; no branch, no commits. `presets/` still holds the 5 empty scaffold dirs (verified) + `react/`, `react-ts/`, `index.ts`. See §4.

## 3. Binding decisions since the anchor
**Embed (owner, 2026-12-02 — verbatim a–d in `.plan/CONTEXT-embed.md`):** (a) `/embed/[id]` —
one URL per cobble · (b) PUBLIC, no sign-in (→ `proxy.ts` public routes) · (c) preview + one
minimal refresh button (`showRefreshButton={true}`, `showOpenInCodeSandbox={false}`,
`showRestartButton={false}`) · (d) embeddable from ANY site — no X-Frame-Options/CSP, no
`next.config.ts` header changes. Decision (b) resolves §20.3.3-20 / §20.5(a) "PENDING owner" —
treat as resolved: the embed is intentionally public/unauthenticated.
**Embed plan-level (owner-reviewed 2026-12-02, `PLAN-embed.md`):** new minimal
`app/embed/globals.css` (NOT a reuse of the (main) file) · extend the shared `SandPreview`
with `embed?: boolean` (NOT a forked `EmbedPreview`) · drop `@vercel/analytics` from embed ·
keep `getCobble` throws-on-DB-error + `notFound()` on miss · gallery path stays behavior-identical.
Per-step decisions (single-segment `'/embed/:id'` pattern; the `height:'100%'` fix keeping the
iframe 2000px cap) recorded per-step in `CONTEXT-embed.md`.

**Sandpack (`PLAN-sandpack.md` §4/§6, executed 2026-12-04/05):** approach (b)+(a) — keep the
template+files model, strip `/package.json` strings, real dependency maps (react/react-dom
pinned ^18.0.0), `customSetup` on the 4 provider sites, `files` + `active:true` as the content
layer; no `bundlerURL`/vite/custom bundler. **Step 7 (user-decided 2026-12-05 — UNVERIFIED):**
the four -ts presets use `environment: 'create-react-app-typescript'` — no shipped sandpack
template sets it; the value only matters for client auto-detection of `react-scripts-ts`, which
this app does not use; backend external/unverified; flip-back = 4-line edit (`HANDOFF-sandpack.md`).
Also binding: `template:` lines commented out, NOT deleted (type line + import kept for
reference); commented-out `next`/`next-ts` presets + bundles stay (no resurrection, no
deletion); keep the `files` asymmetry — `SandEditorLoaded` bare `cobble.files` (no cast),
`SandEditor` `presets[preset].files as SandpackFiles`.

**Preset-switch refresh (2026-12-05, `1bfc893` + `CONTEXT-ui.md`):** `key={preset}` remount;
provider metadata read from the selected preset; accepted tradeoff — editor undo + SandLayout
state reset on switch ("start with this starter bundle" behavior). Owner acceptance unverified.

**Still binding from the baseline:** the baseline+diff acceptance protocol (tsc delta vs the
5-residual baseline must stay empty; grep gates; no `next build` gate) — `.plan/CONTEXT-ui.md` + §20.

## 4. Pending / owner-gated — do NOT mark done
- **Manual visual checklist** — `cobbles-context.md` §20.6 (8 items): PENDING, owner-only, not
  automated. Nothing recorded since the anchor marks any item done.
- **Step 22 (optional)** — `.plan/PLAN.md`: gitignore `.plan/` so `git status` is clean: TODO,
  owner has NOT confirmed; DO NOT run unless explicitly asked. Premise drifted since the
  anchor: `a85630e` committed several `.plan/` artifacts (now tracked), `.plan/` is NOT in
  `.gitignore` (verified), and the tree carries the uncommitted CONTEXT.md rename (§1).
- **Preset folder migration** — `PLAN-presets.md` + `CONTEXT-presets.md`: all steps TODO, no
  branch/commits; treat as owner-gated (never confirmed to start). If ever run: its Step 1
  branch point (`feat/update-embed` @ `5a4d4fb`) is STALE — embed moved on (`a55a8e2`, merged
  `ae77d30`); re-pick the base. Its Step 6 (NEWNEWNEW cleanup in `presets/react/files/App.p.jsx`,
  content verified present) is explicitly owner-gated/skippable.
- **Runtime verification** — no build/dev run exists for any workstream (§20.3.4); the owner's
  browser checks are the only runtime proof.

## 5. Docs created since the anchor (drill-in pointers)

| Path | Purpose |
|---|---|
| `.plan/CONTEXT-embed.md` | Embed context: owner decisions a–d, architecture, per-step decisions, gotchas |
| `.plan/PLAN-embed.md` | Embed plan — steps 1–6 all DONE with acceptance + hashes |
| `.plan/HANDOFF-embed.md` | Embed handoff — DONE, owner verification 2026-12-04, gotchas |
| `.plan/PLAN-sandpack.md` | Sandpack feasibility + 7-step plan (all DONE) |
| `.plan/HANDOFF-sandpack.md` | Sandpack handoff — DONE list, gotchas, unverified -ts environment note |
| `.plan/PLAN-presets.md` | Preset-folder migration plan — all TODO (not started) |
| `.plan/CONTEXT-presets.md` | Preset-migration decisions/conventions (not started) |
| `.plan/CONTEXT-ui.md` | UNTRACKED — renamed old UI-migration CONTEXT.md: binding UI decisions, conventions, preset-switch refresh section |
| `.plan/PLAN.md`, `.plan/HANDOFF.md`, `.plan/cobbles-context.md` | Pre-existing UI-migration bridge docs (baseline; §20 = anchor state) |

## 6. Don't touch / conflicts introduced since the anchor
- **Baseline noise stays** (§20.4): the 5 presets tsc residuals (re-verified), the commented
  `@heroui/react` import in `components/Navigation.tsx:3`, presets/** residuals — do NOT "fix".
  The 5 empty `presets/` scaffold dirs stay until preset-migration Step 2 runs.
- **Conflict — `CONTEXT-ui.md` says "do NOT touch `app/embed/**`":** that rule governed the
  UI-migration run only; the later owner-approved embed workstream fixed `app/embed/**` on
  purpose. For `app/embed/**`, `PLAN-embed.md`/`HANDOFF-embed.md`/`CONTEXT-embed.md` are
  authoritative.
- **Conflict — §20.5(a) marks the embed-public question PENDING:** resolved by owner decision
  (b) (PUBLIC). Don't add Clerk/auth to embed; keep `'/embed/:id'` in `isPublicRoute`; keep the
  empty `<head>`; do NOT re-add `@vercel/analytics`.
- **`SandPreview` is shared gallery+embed:** gallery path must stay byte-identical;
  `showRestartButton`/`showOpenInCodeSandbox` stay false everywhere.
- **`constants/presets.ts`:** commented-out `template:` lines and `next`/`next-ts` blocks are
  kept-as-reference — do not delete/uncomment; the `template?:` type line stays.
- Do NOT resurrect deleted/commented-out code; do NOT touch `.next/` (stale, contains NEWNEWNEW);
  do NOT touch `pages/api/` or `.env.local` (deliberate scoping, §20.4).
- Shell hazards still true: quote parenthesized paths (`app/(main)/**`); prefer `git -C` over `cd`.
- The working tree carries the uncommitted `.plan/CONTEXT.md` rename — don't commit it as new
  work by accident; this CONTEXT.md is its replacement. Never commit on `main`; current branch
  is `release/update`.