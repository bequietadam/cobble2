# PLAN — Cobbles UI migration (feat/update)

> Status legend: `TODO` / `IN_PROGRESS` / `DONE` / `BLOCKED`
> Branch: all edits and commits happen on `feat/update` (working tree starts on `main` — Step 1).
> Commit convention (per step): `git commit -m "step N: <title>"` (run `git -C <repo> ...` with the repo path resolved from the session). Steps with no edits (1, 20, 21) have no commits.
> Context rule: each step may read **only** the files listed under "Reads".

## Assumptions (owner decisions — binding, do not re-derive)

1. **Scope = UI + tiny enablers only.** Enablers: `@heroui/react` import in `components/SandEditorLoaded.tsx` → `./ui` (with call-site migration to the simplified API — see #7); `Globals.d.ts` declarations for `*.p.jsx`/`*.p.tsx` + `tsconfig.json` exclusion of `presets/**`; `next.config.ts` → typed `export default`; `proxyy.ts` → `proxy.ts` rename (Clerk logic unchanged) — **owner decision 2026-12-02: KEEP as a step**; delete accidental `tsconfig copy.json`; remove unused `reactTs` import + `console.log('here: ', reactTs)` from `app/(main)/layout.tsx` and the same unused import from `app/embed/layout.tsx` (do NOT touch the embed layout's missing `./globals.css` import); fix extensionless `.p` imports in `presets/react-ts/index.ts` (`App.p` → `App.p.tsx`, `index.p` → `index.p.tsx`) and check `presets/react/index.ts` for consistency.
2. **Tailwind = v4-native (no `@config`).** Delete `tailwind.config.js`; encode its intent in `app/(main)/globals.css` via `@theme` + `@custom-variant` (class-based dark). Keep `xs 420px`, `sm 540px`, `md 768px`, `lg 1024px` (incl. `lg:grid-cols-4`, `xs:` classes), `--radius-2xl: 14px`, `--blur-sm: 3px` working.
3. **Motion = `motion/react`.** Swap every `framer-motion` import in the 5 framer-motion components (AlertMessage, CobbleList, ResizablePanel, SandEditorLoaded, TitleCursor) → `motion/react`; remove `framer-motion` from package.json (keep `motion`). Do **NOT** touch `framer-motion` strings inside `constants/presetFiles.ts` / `constants/presets.ts` (embedded starter-file content, not imports). **One file per step** (E1–E5 below).
4. **Dropdown = one consolidated file.** Rewrite `components/ui/Dropdown.tsx` (title small label + selected display + outside-click close + Escape close + options list + aria roles); DELETE `components/ui/Dropdown_d.tsx` (debug duplicate — rendered `{displayText}` for every option). Preserve `interface Option { id: number; name: string | number }`. `components/PresetDropdown.tsx` wires the selected display, controlled by the parent.
5. **Components = one simplified, consistent API (owner decision 2026-12-02 — supersedes "keep existing prop shapes").** Every interactive component takes the same shape: `children?`, `className?: string` (optional, default `''`), and state handled by CSS (hover/active/focus/disabled) — **no color/size/radius/variant props beyond the Button's 3 colors**:
   - **Button**: `children?`, `className?`, `color?: 'primary' | 'default' | 'danger'` (default `'default'`), `disabled?: boolean`, `onClick?: () => void`
   - **Card**: `children?`, `className?` (renders children — no dead props)
   - **Chip**: `children?`, `className?`
   - **Input**: `value`, `onChange`, `placeholder`, `disabled?: boolean`, `endContent?: ReactElement` — `onChange` signature `(newValue: string) => void`
   - **Dropdown**: `title`, `options`, `selected`, `onSelect` — controlled selection (`selected` prop drives the trigger display; `onSelect(option)` fires on choose)
   - `.chip` / `.input` / `.dropdown` / `.button` real styles live in `globals.css`.
6. **Baseline + diff acceptance protocol (adopted 2026-12-02).** Step 1 captures the baseline: `node_modules/.bin/tsc --noEmit` output + baseline grep counts + `git status --porcelain`. Every later step diffs its `tsc --noEmit` output against the baseline — the **delta must be empty** (no new errors introduced). The baseline's known out-of-scope failures (embed route's missing `./globals.css`, etc.) are tolerated identically at every step and recorded as baseline noise. Grep-based acceptance per step remains in addition.
7. **Out of scope (explicitly NOT this plan):** preset-registry conversion (`presetFiles.ts`, `constants/presets.ts`, `presets/index.ts`, `presets/**` beyond the two `index.ts` files); embed/auth wiring (`app/embed/**` incl. `app/embed/layout.tsx`'s missing `./globals.css` import; not-found handling; `pages/api/`; `.env.local`); typed `lib/` docs; `next build` — the embed route is broken and the full build fails by design. Acceptance = `grep` + `tsc --noEmit` diff + `git status` only. Nav/transition logic itself is fixed only as far as the dead-rule revive (Step 9) — nothing else about navigation changes.
8. **Docs update + manual visual checklist at the end (owner decision 2026-12-02: YES).** After the final gate: update `.plan/cobbles-context.md` §20 (gap statuses → done with the commit hashes, §20.1/20.4/20.5 statuses, final-gate results) + run the manual visual checklist (owner-only, not automated).
9. **`.plan/` + `.gitignore` + clean `git status` (owner decision 2026-12-02: adopted 2026-12-01 as "cosmetic, nice" — optional Step 22).** Move the bridge docs (`.plan/PLAN*.md`, `.plan/CONTEXT*.md`, `.plan/HANDOFF.md`, `.plan/cobbles-context.md`, `.plan/.context-parts/`) into `.plan/` + add `.plan/` to `.gitignore`, so `git status --porcelain` is fully clean. **NOT run unless the owner explicitly confirms** — until confirmed, files stay where they are and `git status` shows only untracked bridge files (allowed).

## Steps

### Step 1 — Verify branch & baseline
- **Goal:** Confirm the working tree is clean and on `feat/update` at HEAD `294c4e3` (10 commits ahead of `main`) before any edits; capture the baseline tsc output + grep counts.
- **Reads:** none (git only)
- **Writes:** none (capture baseline outside the repo: e.g. `node_modules/.bin/tsc --noEmit 2>&1 | tee /tmp/tsc-baseline.txt`; also `grep -rn "framer-motion" --include="*.tsx" --include="*.ts" -l .` counts)
- **Acceptance:** `git branch --show-current` prints `feat/update` (run `git checkout feat/update` if not — working tree is clean, untracked bridge files only, so checkout is safe); `git log -1 --oneline` prints `294c4e3`; `git status --porcelain` reports only untracked bridge files; baseline `tsc --noEmit` output captured and recorded in the step's summary (expected baseline: the known embed `./globals.css` failure + whatever else is already unstaged).
- **Status:** TODO
- **Summary:** —
- **Commit:** none (read-only baseline step)
- **Split if:** not applicable.

### Step 2 — `next.config.ts`: typed `export default`
- **Goal:** Replace the untyped CommonJS `module.exports` with a typed Next 16 config.
- **Reads:** `next.config.ts`
- **Writes:** `next.config.ts`
- **Acceptance:** `grep -n "module.exports" next.config.ts` → 0 matches; `grep -n "export default" next.config.ts` → ≥1 match; file contains `import type { NextConfig }`; `export default nextConfig`.
- **Status:** TODO
- **Summary:** —
- **Commit:** `step 2: next.config.ts typed export default`
- **Split if:** not applicable.

### Step 3 — Hygiene: `proxyy.ts` → `proxy.ts` + delete `tsconfig copy.json`
- **Goal:** Give the existing `clerkMiddleware` file its Next-16-conventional name and drop the accidental 51-line duplicate tsconfig. Clerk logic unchanged (owner decision 2026-12-02: keep this step).
- **Reads:** `proxyy.ts`
- **Writes:** none (`git mv proxyy.ts proxy.ts`; `git rm "tsconfig copy.json"`)
- **Acceptance:** `test ! -f proxyy.ts && test -f proxy.ts`; `grep -n "clerkMiddleware\|createRouteMatcher" proxy.ts` → both matched (logic unchanged); `test ! -f "tsconfig copy.json"`; `git status --porcelain` shows `R` + `D`. Baseline tsc delta empty.
- **Status:** TODO
- **Summary:** —
- **Commit:** `step 3: hygiene: proxy.ts rename + tsconfig copy.json deletion`
- **Split if:** not applicable.

### Step 4 — Type-check foundations: `Globals.d.ts` + `tsconfig.json` exclusion
- **Goal:** Declare `*.p.jsx` / `*.p.tsx` modules and stop `tsconfig.json` from globbing `presets/**`, so the react-ts `.p.tsx` files do not leak into the type-check program.
- **Reads:** `Globals.d.ts`, `tsconfig.json`
- **Writes:** `Globals.d.ts`, `tsconfig.json`
- **Acceptance:** `grep -n "p.jsx\|p.tsx" Globals.d.ts` → both declarations present (alongside the existing `*.p.html`, `*.pcss`, `*.p.json`); `grep -n "presets" tsconfig.json` → `exclude` containing `presets/**`. Baseline tsc delta empty.
- **Status:** TODO
- **Summary:** —
- **Commit:** `step 4: type-check foundations: Globals.d.ts + tsconfig exclude`
- **Split if:** not applicable.

### Step 5 — Layouts: remove unused import + `console.log`
- **Goal:** Remove the debug preset import (and its `console.log('here: ', reactTs)`) from `app/(main)/layout.tsx` and the same unused import from `app/embed/layout.tsx`. **Do not** touch the embed layout's missing `./globals.css` import or anything else in the embed route.
- **Reads:** `app/(main)/layout.tsx`, `app/embed/layout.tsx`
- **Writes:** `app/(main)/layout.tsx`, `app/embed/layout.tsx`
- **Acceptance:** `grep -rn "reactTs\|console.log" 'app/(main)/layout.tsx' app/embed/layout.tsx` → no matches; `grep -n "globals.css" app/embed/layout.tsx` → still present (untouched, baseline noise). Baseline tsc delta empty.
- **Status:** DONE
- **Summary:** `app/(main)/layout.tsx`: removed `reactTs` import + `console.log('here: ', reactTs)` (+ trailing blank line); `app/embed/layout.tsx`: removed the same unused `reactTs` import (its `./globals.css` import kept — untouched, baseline noise). `grep reactTs|console.log` → 0 matches; `tsc --noEmit` delta vs baseline → empty (`0242904`). Note: the `react-ts` chain is still in the program — it comes via `constants/presets.ts` → `presets/react/index.ts` → `@presets/index.js` → `presets/index.ts` → `./react-ts`, NOT via the layout imports, so Step 6 should not expect a clean tsc merely after Step 5.
- **Commit:** `step 5: layouts: remove unused import + console.log`
- **Split if:** not applicable (2 files, 1 logical unit).

### Step 6 — `presets/react-ts/index.ts`: full `.p.tsx` extensions (+ react check)
- **Goal:** Import `App.p.tsx` / `index.p.tsx` with full extensions instead of extensionless `.p`; check `presets/react/index.ts` for the same mismatch (it currently uses full `.p.jsx` — expected unchanged).
- **Reads:** `presets/react-ts/index.ts`, `presets/react/index.ts`
- **Writes:** `presets/react-ts/index.ts` (fix), `presets/react/index.ts` (only if inconsistent)
- **Acceptance:** `grep -n "\.p'" presets/react-ts/index.ts` → imports read `App.p.tsx` / `index.p.tsx`; `grep -n "\.p" presets/react/index.ts` → full `.p.jsx` extensions (unchanged or fixed to match). Baseline tsc delta empty.
- **Status:** DONE
- **Summary:** `presets/react-ts/index.ts`: `./files/App.p` → `./files/App.p.tsx`, `./files/index.p` → `./files/index.p.tsx`; `presets/react/index.ts` already uses full `.p.jsx` extensions — unchanged. `tsconfig.json` needed `allowImportingTsExtensions: true` (committed with this step; `noEmit: true` already set) — the owner confirmed this enabler at the Step 6 gate because the react-ts chain survives Step 5 via `constants/presets.ts` (the HANDOFF premise that Step 5 would drop the chain was wrong). Baseline tsc delta: empty (`f806579`).
- **Commit:** `step 6: presets/react-ts: extensionless .p imports`
- **Split if:** if the fix spirals into the `.p.tsx` file contents, split react-ts and react into separate steps.

### Step 7 — `SandEditorLoaded.tsx`: `@heroui/react` import + HeroUI-shaped call-site migration
- **Goal:** Repoint the removed `@heroui/react` import to the local `./ui` and migrate every HeroUI-shaped call site in the file to the simplified API (props + handlers). The file already has the `./ui` trio — the broken part is that the interface it consumed (`color=`, `radius=`, `size=`, `variant=`, `onValueChange`) does not exist in the local components.
- **Reads:** `components/SandEditorLoaded.tsx`
- **Writes:** `components/SandEditorLoaded.tsx`
- **Acceptance:** `grep -rn "@heroui/react" components/ app/` → no matches; `grep -rn "text-default-500\|onValueChange\|radius=\|variant=\|size=" components/SandEditorLoaded.tsx` → no matches; local `Button`/`Input` calls carry only `value`/`onChange`/`placeholder`/`disabled`/`endContent`/`color`/`className`/`onClick`. Baseline tsc delta empty.
- **Status:** DONE
- **Summary:** `components/SandEditorLoaded.tsx`: `@heroui/react` import → `./ui`; removed `color=`/`radius=`/`size=`/`variant=`/`text-default-500`/`onValueChange` (→`onChange`); kept `className` on Delete/Add buttons + endContent Button (`className=""`, owner-approved); kept `value`/`placeholder`/`disabled`/`endContent`/`color`/`onClick` on all call sites; framer-motion import + `Variants` type untouched (Step 15). Grep 2 → 0 matches; grep 1 retained 1 baseline-noise match (commented `@heroui/react` import at `Navigation.tsx:3` — untouched, off-limits). `tsc --noEmit` delta vs baseline: TS2307 gone, TS2741 resolved by `className=""`, nothing new (`003e437`).
- **Commit:** `step 7: SandEditorLoaded: @heroui/react import + simplified API migration`
- **Split if:** if the migration grows beyond one file, split the import fix from the call-site migration into two commits.

### Step 8 — Tailwind v4-native: delete config, `@theme` + `@custom-variant`
- **Goal:** Delete the silently-ignored v3 `tailwind.config.js` (presets: xs 420 / sm 540 / md 768 / lg 1024, borderRadius 14px, backdropBlur sm 3px, class-based dark) and re-encode it in `app/(main)/globals.css` via `@theme` + `@custom-variant`.
- **Reads:** `tailwind.config.js`, `app/(main)/globals.css`
- **Writes:** `app/(main)/globals.css`, `tailwind.config.js` (delete via `git rm`)
- **Acceptance:** `test ! -f tailwind.config.js`; `grep -n "@theme" 'app/(main)/globals.css'` → match; grep all of `--breakpoint-xs: 420px`, `--breakpoint-sm: 540px`, `--breakpoint-md: 768px`, `--breakpoint-lg: 1024px`, `--radius-2xl: 14px`, `--blur-sm: 3px` → all present; `grep -n "@custom-variant" 'app/(main)/globals.css'` → match (class-based dark variant, e.g. `@custom-variant dark (&:where(.dark, .dark *))`). Baseline tsc delta empty.
- **Status:** DONE
- **Summary:** `tailwind.config.js` deleted (git rm); `app/(main)/globals.css` now carries `@custom-variant dark (&:where(.dark, .dark *));` + `@theme` with `--breakpoint-xs: 420px` / `--breakpoint-sm: 540px` / `--breakpoint-md: 768px` / `--breakpoint-lg: 1024px` / `--radius-2xl: 14px` / `--blur-sm: 3px` (11 lines added, rest of file untouched). `tsc --noEmit` delta vs baseline: empty (known residuals identical; `SandEditorLoaded` TS2307 already gone from the Step-7 fix). Commit `36a7f2e`.
- **Commit:** `step 8: Tailwind v4-native: config deletion + @theme`
- **Split if:** if the config deletion and the @theme rewrite are too big to land as one commit, split the deletion and the rewrite into two commits.

### Step 9 — globals.css: revived page transition + dead rules + `.hero h1` + `.chip` / `.input`
- **Goal:** Fix the invalid `rgba(f, f, f, .2)` color; **revive** the page transition (move `transition-property: opacity, filter; transition-timing-function: ease-in-out; transition-duration: 250ms;` onto `#container` — the element the transition is actually added to — and keep `.page-transition` as `opacity: 0; filter: blur(12px)` only; delete the dead `.container` rule — targets are `id='container'`, not `.container`); delete the dead `@media (prefers-color-scheme)` var block and unused `--background-start-rgb`/`--background-end-rgb`; restyle `.chip` (small pill — not `border-radius: 50%` + `#008` background) and `.input` (no `darkolivegreen` background; `.end-content` plain flex slot, not a blue block).
- **Reads:** `app/(main)/globals.css`, `components/TransitionLink.tsx`, `app/(main)/template.tsx`
- **Writes:** `app/(main)/globals.css`
- **Acceptance:** `grep -rn "rgba(f" 'app/(main)/globals.css'` → none; `grep -rn "prefers-color-scheme" 'app/(main)/globals.css'` → none; `grep -rn "\.container\b" 'app/(main)/globals.css'` → none; `grep -rn "#008\|darkolivegreen\|border-radius: 50%" 'app/(main)/globals.css'` → none; `grep -n "transition-property" 'app/(main)/globals.css'` → ≥1 match, attached to `#container`; `grep -n "\.page-transition" 'app/(main)/globals.css'` → match (opacity + filter only). Baseline tsc delta empty.
- **Status:** DONE
- **Summary:** `app/(main)/globals.css`: invalid `rgba(f, f, f, .2)` removed via sane `.hero h1` restyle (small heading: 1.5rem/700/#fff, no dead colors); transition revived — `transition-property/timing/duration` moved onto `#container`, `.page-transition` now `opacity: 0; filter: blur(12px)` only, dead `.container` rule deleted; `@media (prefers-color-scheme)` block + unused `--background-start-rgb`/`--background-end-rgb` removed; `.chip` → small pill (inline-flex, radius 9999px, #333/#444, 0.75rem); `.input` → no darkolivegreen (#333) + `.end-content` plain flex slot; `.hero h1` restyled consistently. All acceptance greps pass; tsc delta vs baseline = empty (only the Step-1 baseline's @heroui TS2307 residual is gone — fixed by Step 7). Commit `a0f6da0`.
- **Commit:** `step 9: globals.css: page transition revived + dead rules + chip/input styles`
- **Split if:** not applicable (one logical unit on one file — if too big, split the transition-revive from the chip/input restyle).

### Step 10 — Card + CobbleList: render children; drop dead prop/classes
- **Goal:** Make `Card` actually render children with a `className` passthrough; remove the dead `isFooterBlurred` prop, dead `shadow-medium` + `from-primary-100` HeroUI classes, and the dead `cardVariants` block from `CobbleList` (the usage is commented out) — `Card` call site then passes no dead props.
- **Reads:** `components/ui/Card.tsx`, `components/CobbleList.tsx`
- **Writes:** `components/ui/Card.tsx`, `components/CobbleList.tsx`
- **Acceptance:** `grep -rn "isFooterBlurred\|shadow-medium\|from-primary-100\|cardVariants" components/` → none; `grep -n "{children}" components/ui/Card.tsx` → match; `grep -n "className" components/ui/Card.tsx` → match. Baseline tsc delta empty.
- **Status:** DONE
- **Summary:** `components/ui/Card.tsx` rewritten: `children?`, `className?` (default `''`), renders children via `<div className={className}>`; `components/CobbleList.tsx`: dropped dead `cardVariants` block + commented-out usage lines, dead `isFooterBlurred` on the `<Card>` call site, dead `shadow-medium` + `from-primary-100` classes from the overlay (gradient now `bg-linear-to-r to-black`). tsc delta vs pre-edit: only the expected `isFooterBlurred` TS2322 disappeared; no new errors (`d132867`).
- **Commit:** `step 10: Card + CobbleList: children + dead prop/classes`
- **Split if:** not applicable (2 files, 1 logical unit).

### Step 11 — Button + Chip + Input: simplified API polish
- **Goal:** Button gains optional `className` (default `''`), keeps `color` ('primary' | 'default' | 'danger') + `disabled` + `onClick`, drops the unused 'secondary'; all hover/active/focus/disabled states handled in CSS (`button.primary`, `button.default`, `button.danger`, `button:disabled`). Chip passes `className`; Input keeps `value`/`onChange`/`placeholder`/`disabled`/`endContent` (already matches the simplified API); `.end-content` slot dressed consistently.
- **Reads:** `components/ui/Button.tsx`, `components/ui/Chip.tsx`, `components/ui/Input.tsx`, `app/(main)/globals.css`
- **Writes:** `components/ui/Button.tsx`, `components/ui/Chip.tsx` (+ `app/(main)/globals.css` for the disabled/focus/hover states)
- **Acceptance:** `grep -n "color" components/ui/Button.tsx` → `'primary' | 'default' | 'danger'` union; `grep -rn ":disabled\|:hover\|:focus-visible" components/ui/Button.tsx 'app/(main)/globals.css'` → ≥1 match; `grep -rn "secondary" components/ui/Button.tsx` → none; `grep -n "className" components/ui/Chip.tsx` → match. Baseline tsc delta empty (Card/Chip/Input unchanged in shape — call sites still compile).
- **Status:** DONE
- **Summary:** `components/ui/Button.tsx` simplified (`children?`, `className?` default `''`, `color?: 'primary' | 'default' | 'danger'` default `'default'`, `disabled?`, `onClick?`; 'secondary' dropped); `components/ui/Chip.tsx` gains optional `className` (default `''`, rendered `chip ${className}`); `components/ui/Input.tsx` already matches — unchanged; globals.css button block gains `:active`, `:focus-visible`, `:disabled` (+ `:disabled:hover/:active`) states. tsc delta vs baseline: empty (only Step-7 fixes removed; nothing new). Commit `0666f08`.
- **Commit:** `step 11: Button + Chip + Input: simplified API polish`
- **Split if:** not applicable.

### Step 12 — Motion E1: `AlertMessage`
- **Goal:** Swap `framer-motion` → `motion/react`.
- **Reads:** `components/AlertMessage.tsx`
- **Writes:** `components/AlertMessage.tsx`
- **Acceptance:** `grep -n "framer-motion" components/AlertMessage.tsx` → none; `grep -n "motion/react" components/AlertMessage.tsx` → match. Baseline tsc delta empty.
- **Status:** DONE
- **Summary:** `components/AlertMessage.tsx`: single import line swapped `framer-motion` → `motion/react` (`import { motion } from "motion/react"`); no other changes. tsc --noEmit delta vs baseline: fewer errors, nothing new (Step-1 baseline's CobbleList/SandEditorLoaded errors already fixed by earlier steps; remaining residuals identical). Commit `46e2f1f`.
- **Commit:** `step 12: motion E1: AlertMessage → motion/react`
- **Split if:** not applicable (single line).

### Step 13 — Motion E2: `CobbleList`
- **Goal:** Swap `framer-motion` → `motion/react` (file otherwise already simplified in Step 10).
- **Reads:** `components/CobbleList.tsx`
- **Writes:** `components/CobbleList.tsx`
- **Acceptance:** `grep -n "framer-motion" components/CobbleList.tsx` → none; `grep -n "motion/react" components/CobbleList.tsx` → match. Baseline tsc delta empty.
- **Status:** DONE
- **Summary:** `components/CobbleList.tsx`: single import line swapped `framer-motion` → `motion/react` (`import { motion, Variants } from 'motion/react'`); no other changes. `tsc --noEmit` delta vs baseline: empty (only removals — the Step-1 baseline's CobbleList `isFooterBlurred` TS2322 and SandEditorLoaded `@heroui/react` TS2307 already fixed by earlier steps; remaining residuals identical). Commit `d35a5fd`.
- **Commit:** `step 13: motion E2: CobbleList → motion/react`
- **Split if:** not applicable (single line).

### Step 14 — Motion E3: `ResizablePanel`
- **Goal:** Swap `framer-motion` → `motion/react`.
- **Reads:** `components/ResizablePanel.tsx`
- **Writes:** `components/ResizablePanel.tsx`
- **Acceptance:** `grep -n "framer-motion" components/ResizablePanel.tsx` → none; `grep -n "motion/react" components/ResizablePanel.tsx` → match. Baseline tsc delta empty.
- **Status:** DONE
- **Summary:** `components/ResizablePanel.tsx`: single import line swapped `framer-motion` → `motion/react` (`import { PanInfo, motion, useDragControls, useMotionValue } from "motion/react"`); no other changes. `tsc --noEmit` delta vs baseline: empty (baseline's CobbleList/SandEditorLoaded errors already fixed by earlier steps; residuals identical). Commit `9fa4a66`.
- **Commit:** `step 14: motion E3: ResizablePanel → motion/react`
- **Split if:** not applicable (single line).

### Step 15 — Motion E4: `SandEditorLoaded`
- **Goal:** Swap `framer-motion` → `motion/react`. **Same file as Step 7 — the Step-7 migration must land before this step.**
- **Reads:** `components/SandEditorLoaded.tsx`
- **Writes:** `components/SandEditorLoaded.tsx`
- **Acceptance:** `grep -n "framer-motion" components/SandEditorLoaded.tsx` → none; `grep -n "motion/react" components/SandEditorLoaded.tsx` → match. Baseline tsc delta empty.
- **Status:** DONE
- **Summary:** `components/SandEditorLoaded.tsx`: single import line swapped `framer-motion` → `motion/react` (`import { AnimatePresence, Variants, motion } from 'motion/react'`); no other changes. `tsc --noEmit` delta vs baseline: only removals (baseline's CobbleList `isFooterBlurred` TS2322 + SandEditorLoaded `@heroui/react` TS2307 already fixed by earlier steps); residuals identical, nothing new. Commit `7cbadca`.
- **Commit:** `step 15: motion E4: SandEditorLoaded → motion/react`
- **Split if:** not applicable (single line).

### Step 16 — Motion E5: `TitleCursor`
- **Goal:** Swap `framer-motion` → `motion/react`.
- **Reads:** `components/TitleCursor.tsx`
- **Writes:** `components/TitleCursor.tsx`
- **Acceptance:** `grep -n "framer-motion" components/TitleCursor.tsx` → none; `grep -n "motion/react" components/TitleCursor.tsx` → match. Baseline tsc delta empty.
- **Status:** DONE
- **Summary:** `components/TitleCursor.tsx`: single import line swapped `framer-motion` → `motion/react` (`import { motion } from 'motion/react'`); no other changes. tsc --noEmit delta vs baseline: empty (only removals of Step-1 baseline errors already fixed by earlier steps; residuals identical). Commit `cff9c6b`.
- **Commit:** `step 16: motion E5: TitleCursor → motion/react`
- **Split if:** not applicable (single line).

### Step 17 — `package.json`: drop `framer-motion`
- **Goal:** Remove `framer-motion` from `package.json` while keeping `motion` ^12.23.24.
- **Reads:** `package.json`
- **Writes:** `package.json`
- **Acceptance:** `grep -n "framer-motion" package.json` → none; `grep -n '"motion"' package.json` → match; `grep -n "framer-motion" constants/presetFiles.ts constants/presets.ts` → matches still present (untouched, expected). Baseline tsc delta empty.
- **Status:** DONE
- **Summary:** `package.json`: removed `framer-motion` ^12.23.24; kept `motion` ^12.23.24; all other deps untouched. `tsc --noEmit` delta vs baseline: empty (only baseline removals — Step-1's CobbleList `isFooterBlurred` TS2322 and SandEditorLoaded `@heroui/react` TS2307 already fixed by earlier steps). Commit `02d0b92`.
- **Commit:** `step 17: package.json: drop framer-motion`
- **Split if:** not applicable.

### Step 18 — Dropdown: rewrite one file, delete debug duplicate
- **Goal:** Write ONE Dropdown — title small label + selected display + outside-click close + Escape close + options list + aria roles (`aria-haspopup="listbox"`, `aria-expanded`, `role="listbox"`, `role="option"`, `aria-selected`), `interface Option { id: number; name: string | number }` preserved, `selected` controlled prop drives the trigger display — and add real `.dropdown` styles in `globals.css`. DELETE `Dropdown_d.tsx` (debug duplicate with the `{displayText}`-every-option bug).
- **Reads:** `components/ui/Dropdown.tsx`, `components/ui/Dropdown_d.tsx`, `components/ui/index.tsx`, `app/(main)/globals.css`
- **Writes:** `components/ui/Dropdown.tsx`, `components/ui/Dropdown_d.tsx` (delete via `git rm`), `components/ui/index.tsx` (unchanged in shape — Dropdown still exported), `app/(main)/globals.css` (dropdown styles)
- **Acceptance:** `grep -rn "Dropdown_d" components/ app/` → none; `grep -n "displayText\|every.*option\|option.*display" components/ui/Dropdown.tsx` → no matches; `grep -n "interface Option" components/ui/Dropdown.tsx` → match; `grep -n "Escape\|outside\|aria-\|listbox" components/ui/Dropdown.tsx` → matches; `grep -n "selected" components/ui/Dropdown.tsx` → match (controlled). Baseline tsc delta empty.
- **Status:** DONE
- **Summary:** `components/ui/Dropdown.tsx` rewritten (title small label + selected display + outside-click close + Escape close + options list + aria roles + `interface Option` preserved; `selected` controlled prop drives the trigger display); `Dropdown_d.tsx` deleted via `git rm` (no references anywhere); `app/(main)/globals.css` gained real `.dropdown` styles (+ trigger inner .title/.value/.arrow + list/option listbox). `.dropdown` block neutralizes the global `button` rule (shadow/padding/radius). Commit `e061b67`. tsc delta vs baseline: ONE new error — `components/PresetDropdown.tsx(55,51)` still passes the old `onOptionSelect` API (owner-disabled this step; migration lands in Step 19). Greps 1–5 all pass.
- **Commit:** `step 18: Dropdown: one consolidated file, debug duplicate deleted` (`e061b67`)
- **Split if:** if the rewrite exceeds one logical unit, do the rewrite + CSS in one commit — do NOT split into two dropdown files (the whole point is one consolidated dropdown).

### Step 19 — PresetDropdown: wire the selected display
- **Goal:** Make `PresetDropdown` render the selected preset name via the consolidated Dropdown (controlled `selected` prop + `onSelect` wiring; no more static-only title; no more commented HeroUI block).
- **Reads:** `components/PresetDropdown.tsx`, `components/ui/Dropdown.tsx`, `components/SandEditor.tsx`, `components/SandEditorLoaded.tsx`
- **Writes:** `components/PresetDropdown.tsx`
- **Acceptance:** `grep -n "selected" components/PresetDropdown.tsx` → match; reading the file, the dropdown is rendered with the selected prop (not a static title only); `grep -n "Option\|interface" components/PresetDropdown.tsx` → `Option` imported from `./ui/Dropdown`. Baseline tsc delta empty.
- **Status:** DONE
- **Summary:** `components/PresetDropdown.tsx` migrated to the Step-18 API: removed the commented HeroUI block + dead code; Dropdown now rendered with `selected={selectedOption}` (derived via `options.find(o => o.name === selected)`) + `onSelect={onSelect}` (controlled; `Option` imported from `./ui/Dropdown`, interface NOT redefined). Parents unchanged (`SandEditor`/`SandEditorLoaded` pass `selected={preset}` + `onSelect={onChangePreset}` — public behavior kept). Commit `4e0d716`. tsc delta vs baseline: EMPTY (the Step-18 `onOptionSelect` error is gone; 5 presets TS2503/TS2307/TS2345/TS1192×2 identical). Greps 1–3 pass.
- **Commit:** `step 19: PresetDropdown: wire selected display` (`4e0d716`)
- **Split if:** not applicable.

### Step 20 — Final gate: tsc diff + clean status + STOP
- **Goal:** Diff `tsc --noEmit` against the Step-1 baseline (delta must be empty), run the final greps, and confirm `git status --porcelain` shows only untracked bridge files — no tracked modifications uncommitted. No `next build`.
- **Reads:** none
- **Writes:** none
- **Acceptance:** `node_modules/.bin/tsc --noEmit` delta vs baseline → empty (embed `globals.css` failure and any other baseline-recorded out-of-scope failures identical); `grep -rn "framer-motion" components/` → none; `grep -rn "@heroui/react" components/` → none; `git status --porcelain` → only untracked bridge files (`.plan/PLAN*.md`, `.plan/CONTEXT*.md`, `.plan/HANDOFF.md`, `.plan/cobbles-context.md`, `.plan/.context-parts/`), no uncommitted tracked modifications.
- **Status:** DONE
- **Summary:** `tsc --noEmit` delta vs baseline → empty (5 recorded presets residuals identical: App.p.tsx TS2503, index.p.tsx TS2307 + TS2345, react-ts/index.ts TS1192, react/index.ts TS1192; embed `globals.css` noise absent/identical); `framer-motion` in components/ → none; `git status --porcelain` → only untracked bridge files (`.plan/PLAN*.md`, `.plan/CONTEXT*.md`, `.plan/HANDOFF.md`, `.plan/cobbles-context.md`, `.plan/.context-parts/`) — no tracked modifications. NOTE: `@heroui/react` grep has 1 retained match at `components/Navigation.tsx:3` — a commented-out import, recorded baseline noise (Step 7), off-limits for edits; treated as accepted, not a regression.
- **Commit:** none (final gate; STOP after acceptance — do NOT continue past this)

### Step 21 — Docs update + manual visual checklist
- **Goal:** Update `.plan/cobbles-context.md` §20 — mark each fixed gap done with the commit hash + final gate; refresh §20.1 (snapshot: HEAD moves from `294c4e3` to the final hash; "working tree" note), §20.4 (what's NOT done now), §20.5 (suggested order summary → final status). Then run the **manual visual checklist** (owner-only, not automated) and record results.
- **Reads:** `.plan/cobbles-context.md` (§20 only), `git log --oneline` (commit hashes)
- **Writes:** `.plan/cobbles-context.md`
- **Acceptance:** every fixed gap (7–14, 16–19, 21) in §20.3 carries a commit hash + DONE status; §20.1/20.4/20.5 refreshed; manual checklist items checked (owner).
- **Manual visual checklist (owner, no commits):** page transition actually animates on nav click (Home→Editor→Collection; `#container` fades/blurs over 250ms then routes) · dropdown opens/closes (trigger + options list), Escape + outside-click close · selected preset name shows in the trigger (editor page) · cairn grid renders 1→2→3→4 columns + hover/border states · editor page loads with the simplified Button/Input styles · `button:disabled` + `:focus-visible` visible · `.chip` pill renders · dark theme intact throughout.
- **Status:** DONE
- **Summary:** `.plan/cobbles-context.md` §20 rewritten (§20.1 snapshot: HEAD `4e0d716`, 28 commits ahead, +2 090/−8 677, no build, tsc delta EMPTY; §20.2 gains Steps 2–19 table with all 18 hashes; §20.3 gaps 1–3, 7–14, 16, 17, 19 → DONE with hashes; gap 4 PARTIAL; gaps 5/6/15/18 NOT done; gap 20 PENDING owner; §20.3.4 rewritten; §20.4/§20.5 refreshed; §20.6 manual visual checklist recorded PENDING/owner-only — NOT automated). Docs-only, no commit.
- **Commit:** none (docs-only; if the owner wants the docs committed, commit as `step 21: docs: cobbles-context §20 status updates`)

### Step 22 — (optional) `.plan/` + `.gitignore` + clean `git status`
- **Goal:** Move bridge docs into `.plan/` + gitignore `.plan/`, so `git status --porcelain` is fully clean. **OPTIONAL — owner-adopted (2026-12-02) but not yet confirmed; DO NOT run unless explicitly asked.** Files currently live at the repo root (`.plan/PLAN*.md`, `.plan/CONTEXT*.md`, `.plan/HANDOFF.md`, `.plan/cobbles-context.md`, `.plan/.context-parts/`).
- **Status:** TODO (optional)
- **Commit:** none
- **Split if:** not applicable

## Cross-step notes

- Files touched by more than one step: `app/(main)/globals.css` (Steps 8–9), `components/SandEditorLoaded.tsx` (Steps 7 & 15), `components/CobbleList.tsx` (Steps 10 & 13). Keep edits sequential and small.
- Order: branch+baseline (1) → small enablers (2–7) → Tailwind v4-native + globals.css revive (8–9) → UI simplify + call-site migration (10–11) → motion unification (12–17) → Dropdown + PresetDropdown (18–19) → final gate (20) → docs + checklist (21) → optional cosmetic (22).
- Stay on `feat/update` the whole run; re-check `git branch --show-current` before the first commit. Do NOT touch other branches, and do NOT commit anything on `main`.
- Explicitly out of the loop everywhere: `presets/**` (beyond Step 6's two files), `constants/presetFiles.ts` / `constants/presets.ts` (legacy registry — framer-motion strings live there), `pages/api/`, `app/embed/**` (incl. `app/embed/layout.tsx`'s `./globals.css` import — known missing, do NOT fix), any new route or component files.
- The expected final-gate failure (missing embed `globals.css`) is a known out-of-scope fact, not a regression — it appears identically in the baseline and every step's diff.

## Baseline protocol (Steps 8–21 acceptance addition)

Every step (after Step 1) must report a `tsc --noEmit` delta vs the recorded baseline. Steps that change a file's public shape are responsible for migrating **all** its call sites in the same step so the delta closes empty: this applies to Card (Step 10), Button (Step 11), Input (Steps 7/11), Dropdown (Step 18), and SandEditorLoaded (Steps 7/15). Any other delta — including new errors from an unrelated file — is **BLOCKED**, not tolerated. The baseline's known out-of-scope failures are identical at every step and are recorded once at Step 1.
