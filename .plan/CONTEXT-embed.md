# CONTEXT: Cobbles embed player

**Project (1 line):** "Cobbles" — Personal Next.js 16 App Router + Sandpack code-editor
site in `/Users/me/Documents/deepseek-harness/cobbles/cobble2`; this doc covers the
public, iframe-embeddable embed player at `/embed/[id]` (one full-screen cobble per URL).

UI migration (HeroUI → custom components, 21 steps, branch `feat/update` @ adc9591) is DONE
— its docs live in `.plan/CONTEXT.md`, `.plan/HANDOFF.md`, `.plan/PLAN.md`; **do not edit those**.

## Owner decisions (2026-12-02, verbatim)

> (a) URL is `/embed/[id]` — one URL per cobble, not a single fixed cobble;
> (b) PUBLIC — no sign-in (embed must be added to the Clerk public-routes matcher in
> cobble2/proxy.ts, which currently ONLY allows /, /cairn, /editor, /editor/:id — so
> /embed/[id] requires sign-in today, which is a blocker for a public iframe embed);
> (c) preview + one minimal refresh button (SandpackPreview `showRefreshButton={true}`;
> keep `showOpenInCodeSandbox={false}`; `showRestartButton={false}`);
> (d) allow embedding from ANY site (no X-Frame-Options / no frame-ancestors CSP — Next.js
> doesn't set these by default, so keep behavior; do NOT add headers in next.config.ts — not needed).

## Key architectural decisions (the plan takes)

- Embed route is a **separate root layout** (`app/embed/layout.tsx`, no ClerkProvider),
  sibling of `app/(main)/`. No sign-in is needed; the public route is enforced only via
  the `proxy.ts` matcher's `isPublicRoute` list.
- `app/embed/globals.css` is **new and minimal** (tailwind import + `dark` variant +
  body bg/color). Do NOT reuse the (main) file — it carries hero/button-shadow styling
  that must not leak into the full-screen iframe viewer.
- `@vercel/analytics` is **removed** from the embed layout (minimal, public viewer).
- Embed page keeps the server-side `getCobble` fetch (throws on DB errors) and must
  guard the miss with `notFound()` (same pattern as `app/(main)/editor/[id]/page.tsx`);
  the JSON-stringified-then-reparsed `CobbleServer` pattern also stays.
- One extended `SandPreview` (with an `embed` boolean prop, full-viewport wrapper,
  `showRefreshButton={embed}`, `showOpenInCodeSandbox={false}`, `showRestartButton={false}`,
  null-safe preset lookup with `presets.react` fallback) is shared by the (main) gallery
  and the embed — do NOT fork it into a new `EmbedPreview` component.
- `disabled` prop on SandPreview is **removed**; the gallery call site (`components/CobbleList.tsx`)
  drops `disabled={true}`.
- No changes to `next.config.ts` (decision d), `presets/**`, `constants/**`, `pages/api/**`,
  `app/(main)/**`, or `lib/getCobble.ts` (kept as-is).

## Naming / API conventions

- Import aliases: `@components/`, `@constants/`, `@lib/` (tsconfig paths `@* → ./*`).
- `app/embed/*` siblings of `app/(main)/`; `params` arrive as a `Promise<{ id: string }>` (Next 16).
- Sandpack preview props used: `showRefreshButton`, `showOpenInCodeSandbox`,
  `showRestartButton`, `actionsChildren`. `presets[cobble.preset]` — null-safe lookup
  with a known-key fallback (`react`, `react-ts`).
- Embed shell layout keeps: `<html lang="en" className="dark h-full">`, Inter font,
  `<body className="... h-full">`, empty `<head>`.

## Gotchas

- Baseline `tsc --noEmit` (2026-12-02) has **5 pre-existing errors in `presets/**`**
  (react-ts JSX namespace, missing `./App`, no default exports). Every step's acceptance
  is **delta 0** against that baseline — do not "fix" the presets noise.
- `app/embed/layout.tsx` imports `./globals.css` which did **not** exist (build failure by design).
- `app/embed/[id]/page.tsx` had **no not-found guard** — a miss currently casts
  `null` to `CobbleServer` and crashes.
- `components/SandPreview.tsx` is **shared** between the (main) gallery (`components/CobbleList.tsx`)
  and the embed page — edits to it touch both.
- `proxy.ts` `isPublicRoute` currently ONLY allows `/`, `/cairn`, `/editor`, `/editor/:id`;
  `/embed/:id` must be added or the embed still requires sign-in (blocker).
- `getCobble` throws on DB errors; the runtime MongoDB connection is the owner's responsibility —
  runtime verification owner-confirmed 2026-12-04 (embed works, fills the page); CI cannot verify it (tsc/grep/git status only).
- Empty `<head>` in the embed layout is intentional (no chrome/title bar in the embed).

## Step 1 decisions (2026-12-02)

- `app/embed/globals.css` minimal contents: `@import 'tailwindcss';` + `@custom-variant dark (&:where(.dark, .dark *));` + a body reset with `background-color: #0a0a0a; color: #fafafa;` — no hero/button-shadow rules.
- Embed layout kept the empty `<head>` and unchanged Inter/dark/h-full structure; `@vercel/analytics` removed. Commit 8dd44a1.

## Step 2 decisions (2026-12-02)

- Public route pattern: `'/embed/:id'` (single segment, mirrors existing `'/editor/:id'`), not `'/embed/:id/**'` — embed page is the only page under `app/embed/`; recursion/sub-paths are not expected. Commit eb533bc; tsc delta 0 (5 baseline presets errors).

## Step 3 decisions (2026-12-02)

- Embed wrapper: `<div className="h-full w-full">` around the provider/layout; `SandpackProvider style={{ height: '100%' }}` (no rounded-2xl/border/padding chrome); `SandpackPreview showRefreshButton={true}`, `showOpenInCodeSandbox={false}`, `showRestartButton={false}`. Gallery path keeps today's exact behavior (`showRefreshButton={false}`, `showOpenInCodeSandbox={false}`, fragment wrapper, `SandpackLayout border:'none'`); chrome comment removed. (Commit 545102b.)
- Null-safe preset lookup: `const preset = presets[cobble.preset] ?? presets.react;` (registry key `react` confirmed to exist; no new key added).
- `SandPreview` props: `embed?: boolean` replaces `disabled`; non-embed call sites pass no `embed` and are unaffected.

## Step 4 decisions (2026-12-02)

- `<SandPreview cobble={cobble} embed />` — boolean shorthand (not `embed={true}`): embed is the single boolean flag that selects the full-viewport/no-chrome mode; shorthand reads cleanest as a one-line call. Commit 5a4d4fb; tsc delta 0 (5 baseline presets errors).

## Step 6 decisions (2026-12-04)

- Root cause: Sandpack's stitches theme sets `.sp-layout > .sp-stack` layout height default to "300px" ($layout$height) while SandpackLayout's inline style only sets `border: 'none'`, so the stack child kept 300px. Fix: `height: '100%'` inline on `SandpackLayout` + `style={{ height: '100%' }}` on `SandpackPreview` (typed PreviewProps.style, forwarded to the stack div) — embed branch only.
- html/body/wrapper chain already full-height (`h-full` on html/body + `<div className="h-full w-full">` + provider `style={{ height: '100%' }}`); iframe fills its container (height:100% class) but its 2000px max-height cap is intentionally kept; gallery path byte-identical.
- Owner-verified live 2026-12-04: the embed fills the page and works.
