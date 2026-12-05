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
