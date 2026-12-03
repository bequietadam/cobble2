# HANDOFF — Cobbles UI migration (feat/update)

Session bridge for the UI migration plan. Source of truth: `.plan/PLAN.md` (steps, acceptance, retry strategy). Binding conventions: `.plan/CONTEXT.md`. Old context-build handoff preserved at `.plan/.context-parts/HANDOFF-old-context-build.md`.

## What

Migrate the `feat/update` branch (Next.js 16 + Sandpack + Clerk, HeroUI/NextUI removed) to a clean, simplified, consistent component set:
- ~21 steps in `.plan/PLAN.md` (Step 22 optional/cosmetic — NOT run unless owner confirms).
- Completed per step with a commit on `feat/update`; this file is updated after every step.

## Branch & baseline

- Working tree started on `main` — `feat/update` checked out in Step 1 (clean tree, untracked bridge files only).
- Branch: `feat/update` @ `294c4e3` (10 commits ahead of main; do NOT push).
- **Baseline tsc** (`node_modules/.bin/tsc --noEmit`) — captured 2026-12-02, 9 lines / 8 errors:
  - `components/CobbleList.tsx(72,19)` TS2322 — `isFooterBlurred` not on Card
  - `components/SandEditorLoaded.tsx(7,31)` TS2307 — `@heroui/react` not found
  - `components/ui/Dropdown_d.tsx(54,5)` TS2322 — `{}` not assignable to string
  - `presets/react-ts/files/App.p.tsx(1,32)` TS2503 — JSX namespace missing
  - `presets/react-ts/files/index.p.tsx(5,17)` TS2307 — `./App` unresolvable
  - `presets/react-ts/files/index.p.tsx(7,25)` TS2345 — HTMLElement vs Container
  - `presets/react-ts/index.ts(3,8)` TS1192 — extensionless `.p` import, no default export
  - `presets/react/index.ts(2,8)` TS1192 — extensionless-style `.p` import, no default export
- Baseline greps: `framer-motion` in 5 component files (AlertMessage, CobbleList, ResizablePanel, SandEditorLoaded, TitleCursor); `@heroui/react` in `SandEditorLoaded.tsx:7` (+ a commented import in Navigation.tsx); `module.exports` in next.config.ts:18; `Dropdown_d` unreferenced (safe to delete); tailwind.config.js present; proxyy.ts + tsconfig copy.json present; Globals.d.ts lacked `*.p.jsx`/`*.p.tsx`; tsconfig exclude = `node_modules` only.
- **Baseline protocol:** after each step, `tsc --noEmit` delta vs baseline must contain **no NEW errors** (baseline errors disappearing are the goal). A new error → BLOCKED.
- Known out-of-scope noise (expected, do NOT "fix"): `app/embed/layout.tsx` missing `./globals.css` import; `.env.local` dead vars; `pages/api/` legacy routes.

## DONE

**Step 1** — DONE 2026-12-02
- Branch verified/checked out; baseline tsc + greps captured (details above).
- OLD HANDOFF preserved at `.plan/.context-parts/HANDOFF-old-context-build.md`.

**Step 2** — DONE 2026-12-02  (`2f33ce2`)
- next.config.ts: `module.exports` → `export default nextConfig` (typed `NextConfig`, unchanged turbopack rules).
- Baseline tsc delta: empty.

**Step 3** — DONE 2026-12-02  (`5948c37`)
- `git mv proxyy.ts proxy.ts` (100% rename, clerkMiddleware logic unchanged — verified file content); `tsconfig copy.json` deleted (51-line accidental duplicate).
- Baseline tsc delta: empty.

**Step 4** — DONE 2026-12-02  (`bcc9ae8`)
- `Globals.d.ts`: added `declare module '*.p.jsx';` + `declare module '*.p.tsx';` (original `*.p.html`/`*.pcss`/`*.p.json` kept; `*.p.js` stays commented).
- `tsconfig.json`: `exclude` → `["node_modules", "presets/**"]` (presets no longer globbed in; files still pulled in via import chains).
- Baseline tsc delta: empty.

**Step 5** — DONE 2026-12-02  (`0242904`)
- `app/(main)/layout.tsx`: removed unused `reactTs` import + `console.log('here: ', reactTs)`; `app/embed/layout.tsx`: removed the same unused import (its `./globals.css` import kept — untouched, baseline noise).
- Baseline tsc delta: empty. NOTE: the react-ts chain is NOT out of the program — it comes via `constants/presets.ts` → `presets/react/index.ts` → `@presets/index.js` → `presets/index.ts` → `./react-ts`. The layout removal does not drop it.

**Step 6** — DONE 2026-12-02  (`f806579`)
- `presets/react-ts/index.ts`: `.p` → `.p.tsx` (lines 2–3); `presets/react/index.ts` uses full `.p.jsx` — unchanged.
- `tsconfig.json`: added `allowImportingTsExtensions: true` (owner-approved at the Step 6 gate; `noEmit: true` already set). Baseline tsc delta: empty.

**Step 7** — DONE 2026-12-02  (`003e437`)
- `components/SandEditorLoaded.tsx`: `@heroui/react` import → `./ui`; call sites migrated to the simplified API (removed `color=`/`radius=`/`size=`/`variant=`/`text-default-500`/`onValueChange` → `onChange`); kept `className` on Delete/Add buttons + `className=""` on the endContent Button (owner-approved — the local Button requires className until Step 11 makes it optional); `framer-motion` import + `Variants` untouched (Step 15 owns that).
- Baseline tsc delta: empty (TS2307 gone; TS2741 resolved by className=""; nothing new — only the deleted baseline error). PLAN step 7 Status → DONE.

**Step 8** — DONE 2026-12-02  (`36a7f2e`)
- `tailwind.config.js` deleted (`git rm`); `app/(main)/globals.css` gained `@custom-variant dark (&:where(.dark, .dark *))` + `@theme` (xs 420 / sm 540 / md 768 / lg 1024 / radius-2xl 14px / blur-sm 3px).
- Baseline tsc delta: empty (only known residuals; nothing new). PLAN step 8 Status → DONE.

**Step 9** — DONE 2026-12-02  (`a0f6da0`)
- `app/(main)/globals.css`: invalid `rgba(f,f,f,.2)` removed; `.hero h1` restyled (small heading); transition revived (`transition-property/ease-in-out/250ms` on `#container`; `.page-transition` keeps opacity + filter only); dead `.container` rule + `@media (prefers-color-scheme)` var block + `--background-start-rgb/--background-end-rgb` deleted; `.chip` → small pill; `.input` → flat flex slot (no darkolivegreen); `.end-content` → plain flex slot.
- Baseline tsc delta: empty (only the Step-7-fixed TS2307 gone). PLAN step 9 Status → DONE.

**Step 10** — DONE 2026-12-02  (`d132867`)
- `components/ui/Card.tsx`: renders children, `className?` (default ''), no dead props. `components/CobbleList.tsx`: removed `cardVariants` + commented usage, `isFooterBlurred`, `shadow-medium` + `from-primary-100` (overlay → `bg-linear-to-r to-black backdrop-blur-sm`).
- Baseline tsc delta: empty (only the expected CobbleList TS2322 gone). PLAN step 10 Status → DONE.

**Step 11** — DONE 2026-12-02  (`0666f08`)
- `components/ui/Button.tsx`: optional `className` (default ''); color union → 'primary' | 'default' | 'danger', 'secondary' dropped. `components/ui/Chip.tsx`: optional `className` (default ''). `Input.tsx` unchanged (already matched). `globals.css` button block: :active translateY 1px + :focus-visible outline + :disabled (×3) rules.
- Baseline tsc delta: empty (Card/Chip/Input shape unchanged; no secondary call sites). PLAN step 11 Status → DONE.

**Step 12** — DONE 2026-12-02  (`46e2f1f`)
- `components/AlertMessage.tsx`: `framer-motion` → `motion/react` (single import line; no other changes).
- Baseline tsc delta: empty. PLAN step 12 Status → DONE.

**Step 13** — DONE 2026-12-02  (`d35a5fd`)
- `components/CobbleList.tsx`: `framer-motion` → `motion/react` (`motion, Variants`) — single import line.
- Baseline tsc delta: empty. PLAN step 13 Status → DONE.

**Step 14** — DONE 2026-12-02  (`9fa4a66`)
- `components/ResizablePanel.tsx`: `framer-motion` → `motion/react` (`PanInfo, motion, useDragControls, useMotionValue`) — single import line.
- Baseline tsc delta: empty. PLAN step 14 Status → DONE.

**Step 15** — DONE 2026-12-02  (`7cbadca`)
- `components/SandEditorLoaded.tsx`: `framer-motion` → `motion/react` (`AnimatePresence, Variants, motion`) — single import line.
- Baseline tsc delta: empty. PLAN step 15 Status → DONE.

**Step 16** — DONE 2026-12-02  (`cff9c6b`)
- `components/TitleCursor.tsx`: `framer-motion` → `motion/react` (`motion`) — single import line.
- Baseline tsc delta: empty. PLAN step 16 Status → DONE.

**Step 17** — DONE 2026-12-02  (`02d0b92`)
- `package.json`: dropped `framer-motion` ^12.23.24; kept `motion` ^12.23.24. (`constants/presetFiles.ts` / `constants/presets.ts` strings untouched — embedded starter-file content.)
- Baseline tsc delta: empty. PLAN step 17 Status → DONE.

**Step 18** — DONE 2026-12-02  (`e061b67`)
- `components/ui/Dropdown.tsx` rewritten: title small label + selected display + outside-click close + Escape close + options list + aria roles (`aria-haspopup="listbox"`, `aria-expanded`, `role="listbox"`, `role="option"`, `aria-selected`); `interface Option { id: number; name: string | number }` preserved; `selected` controlled prop drives the trigger display (`{selected != null ? selected.name : 'Select an option…'}`, no local selected state). `components/ui/Dropdown_d.tsx` deleted via `git rm` (no references — greps confirm); `app/(main)/globals.css` gained real `.dropdown` styles (trigger/list/option + neutralizes global button rule). `components/ui/index.tsx` UNCHANGED (still exports `Dropdown`; never referenced `_d`).
- Baseline tsc delta: ONE NEW error — `components/PresetDropdown.tsx(55,51)` still passes the old `onOptionSelect` API (owner-disabled this step per task; Step 19 owns the migration). Known errors otherwise identical (presets TS2503/TS2307/TS2345/TS1192 ×2). All 5 greps pass; `Dropdown_d` refs → none. PLAN step 18 Status → DONE (commit `e061b67`).

**Step 19** — DONE 2026-12-02  (`4e0d716`)
- `components/PresetDropdown.tsx`: migrated to the Step-18 Dropdown API — removed the commented HeroUI block + dead code; Dropdown rendered with controlled `selected={selectedOption}` (derived via `options.find(o => o.name === selected)`) + `onSelect={onSelect}`; `Option` imported from `./ui/Dropdown` (interface NOT redefined). Parents (`SandEditor`/`SandEditorLoaded`) unchanged — `selected={preset}` + `onSelect={onChangePreset}` (public behavior kept).
- Baseline tsc delta: EMPTY (the Step-18 `onOptionSelect` error at line 55 is gone; 5 presets TS2503/TS2307/TS2345/TS1192×2 identical). Greps 1–3 pass. PLAN step 19 Status → DONE (commit `4e0d716`).

**Step 20** — DONE 2026-12-02  (commit: none)
- Final gate — no `next build`. `tsc --noEmit` delta vs baseline: EMPTY — 5 recorded presets residuals identical (App.p.tsx TS2503, index.p.tsx TS2307 + TS2345, react-ts/index.ts TS1192, react/index.ts TS1192); Step-1 noise (CobbleList TS2322, SandEditorLoaded TS2307, Dropdown_d TS2322) all gone, embed `globals.css` noise absent; no new errors. `grep -rn "framer-motion" components/` → none. `grep -rn "@heroui/react" components/` → 1 retained match: `components/Navigation.tsx:3` — a commented-out import, recorded Step-7 baseline noise, off-limits for edits (treated as accepted, not a regression). `git status --porcelain` → only untracked bridge files (`.plan/.context-parts/`, `.plan/CONTEXT.md`, `.plan/HANDOFF.md`, `.plan/PLAN.md`, `.plan/cobbles-context.md`) — no uncommitted tracked modifications. PLAN step 20 Status → DONE.

**Step 21** — DONE 2026-12-02  (commit: none — docs-only)
- `.plan/cobbles-context.md` §20 rewritten: §20.1 snapshot refreshed (28 commits ahead, HEAD `4e0d716`, diff vs main +2 090/−8 677, no build, tsc delta EMPTY — 5 presets residuals identical); §20.2 gained a Steps 2–19 table (all 18 commits + hashes); §20.3 gaps — 1–3, 7–14, 16, 17, 19 DONE with hashes; gap 4 PARTIAL (Step 5; old-registry chain unchanged); gaps 5/6 NOT done; gap 15 NOT done (embed globals.css, out of scope, broken by design); gap 18 NOT done (not-found wiring); gap 20 PENDING (owner); gap 21 partial (proxy wired, routes/.env.local untouched); §20.3.4 rewritten (no build, proxy activation unverified, Navigation.tsx:3 commented `@heroui/react` import retained as accepted baseline noise); §20.4/§20.5 refreshed; §20.6 manual visual checklist recorded PENDING/owner-only (8 items, NOT automated — owner must run them).
- Docs-only; no commits (bridge file left untracked). PLAN step 21 Status → DONE.

**Fix — editor/[id] not-found guard** — DONE 2026-12-02  (`adc9591`)
- `app/(main)/editor/[id]/page.tsx`: `getCobble` result falsy (miss/missing id) → `notFound()` from `next/navigation` before the JSON round-trip/cast — renders the existing `app/(main)/not-found.tsx` for misses. One early-return guard; `CobbleServer` cast, render path and all other files untouched. (Embed `[id]` route remains unfixed — out of scope.)
- Baseline tsc delta: EMPTY (5 known presets residuals identical).

## TODO (remaining)

**None of the plan steps remains automated.** Step 22 (optional `.plan/` move) NOT started — owner hasn't confirmed. Remaining known gap: the embed `[id]` not-found guard (gap 20.3.3-18) — the (main) editor `[id]` route is FIXED (`adc9591`); embed `[id]` remains NOT done (out of scope). The owner-only manual visual checklist (§20.6, 8 items) is PENDING and requires `next dev` — it is NOT done and must not be marked done by any agent.

## NEXT

**Owner-only:** run the manual visual checklist in §20.6 (`next dev`, Home→Editor→Collection) and record results. Step 22 is optional and NOT started.

## BLOCKED

None. All automated plan steps (1–21) plus the editor/[id] not-found fix are DONE on `feat/update` @ `adc9591` — final gate: tsc delta EMPTY, greps clean, `git status` shows only untracked bridge files. Remaining is owner-only work: manual visual checklist (§20.6) + optional Step 22 (`.plan/` move, not started).
