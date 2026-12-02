# 11. Styling

## 11.1 Tailwind config (summary — full verbatim in §13.5)

`tailwind.config.js` (31 lines) — verified identical to §13.5. What matters for styling:

| Key | Value | Effect |
|---|---|---|
| `theme.screens` | `xs: 420px, sm: 540px, md: 768px, lg: 1024px` | **Replaces** the default screen set (no `base`/`xl`/`2xl` exist). `xs`/`sm`/`md` are non-default overrides — `xs` is **420px, not** any Tailwind default; `sm` 540px and `md` 768px differ from defaults 640/768 (md coincidentally matches). |
| `theme.extend.borderRadius.2xl` | `14px` | Overrides default `rounded-2xl` (1rem). Used in 3 live places (§11.7). |
| `theme.extend.backdropBlur.sm` | `3px` | Overrides default `backdrop-blur-sm` (4px). Used once: `CobbleList.tsx:80`. |
| `darkMode` | `"class"` | Dark mode driven by a `dark` class on `<html>`, not media query. |
| `plugins` | `[nextui({ prefix: 'cobbles' })]` | NextUI theme utilities; `cobbles-` prefix set but **never used** (zero matches, §10.8). |
| `content` | `./pages/**`, `./components/**`, `./app/**`, `./node_modules/@nextui-org/theme/dist/**` | Standard globs + NextUI theme dist (required for NextUI-generated utilities to be emitted). |

PostCSS: `postcss.config.js` (6 lines) — `tailwindcss` + `autoprefixer` (full content in §13).

## 11.2 Global CSS — `app/globals.css` (54 lines, full verbatim)

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

/* no light mode for now */
:root {
  --foreground-rgb: 255, 255, 255;
  --background-start-rgb: 0, 0, 0;
  --background-end-rgb: 0, 0, 0;
}

@media (prefers-color-scheme: dark) {
  :root {
    --foreground-rgb: 255, 255, 255;
    --background-start-rgb: 0, 0, 0;
    --background-end-rgb: 0, 0, 0;
  }
}

body {
  color: rgb(var(--foreground-rgb));
  background: black;
}

.hero h1 {
  font-weight: 900;
  transition: transform .12s ease-out;
}


.alert-error {
  /* width: 100%; */
  color: crimson;
  position: fixed;
  top: 63px;
  left: 34px;
}
.alert-success {
  /* width: 100%; */
  color: teal;
  position: fixed;
  top: 63px;
  left: 34px;
}

.container {
  transition-property: opacity, filter;
  transition-timing-function: ease-in-out;
  transition-duration: 250ms;
}
.page-transition {
  opacity: 0;
  filter: blur(12px);
  transition-duration: 250ms;
}
```

Rule-by-rule:

| Rule | Purpose / consumer |
|---|---|
| `@tailwind base/components/utilities` | Standard directives; this file is the **only** CSS entry (imported at `app/layout.tsx:1`, and by dead `app/layoutWorkaround.tsx:1`). |
| `:root` vars (L6-10) | create-next-app leftovers. `--foreground-rgb` **used** at L21; `--background-start-rgb`/`--background-end-rgb` **defined but never used** (dead — `body` hardcodes `background: black` at L22 instead of a gradient from them). |
| `@media (prefers-color-scheme: dark)` (L12-18) | Re-declares the **identical** values — a no-op (both branches are black/white). Only `prefers-color-scheme` in the app. |
| `body` (L20-23) | Text color `rgb(var(--foreground-rgb))` = white; background hardcoded `black`. |
| `.hero h1` (L25-28) | `font-weight: 900` + `transform` transition `.12s ease-out`. Consumer: `components/TitleCursor.tsx:40` — `<div className="hero …">` wrapping per-letter `motion.h1` elements (framer-motion animates `top`/`left`/`opacity`; the transform transition smooths it). |
| `.alert-error` / `.alert-success` (L31-44) | `position: fixed; top: 63px; left: 34px` (just below the 3rem navbar), color `crimson` / `teal`. **Verified used** by `components/AlertMessage.tsx:24`: `className={\`alert-${type === 'error' ? 'error' : 'success'}\`}` on a `motion.div` (framer-motion fade+slide `y: 20→0`, 0.15s). |
| `.container` (L46-50) | `transition-property: opacity, filter; ease-in-out; 250ms`. **DEAD RULE — no element carries `class="container"`.** The transition target is the element with **id** `container` (`app/template.tsx:10`), which has no such class. |
| `.page-transition` (L51-55) | `opacity: 0; filter: blur(12px); transition-duration: 250ms`. Applied by `components/TransitionLink.tsx:23` — `document.querySelector("#container")?.classList.add("page-transition")`, then `await sleep(250)`, then `router.push(href)` (L19-26). **Gotcha:** because the target element never receives `transition-property` (the `.container` class is dead), the opacity/blur change is **instant, not animated** — the 250ms duration is inert. The intended fade-out never smoothly renders. |

## 11.3 Fonts

- **Inter** via `next/font/google` — `app/layout.tsx:4` (`import { Inter } from 'next/font/google'`), `layout.tsx:8` (`const inter = Inter({ subsets: ['latin'] })`), applied to `<body className={inter.className + ' ' + 'h-full'}>` at `layout.tsx:25`.
- Dead duplicate: `app/layoutWorkaround.tsx:2,26` (same Inter import + body class — file is dead, see §18).
- **No other app fonts.** Only font utility in app source: `font-bold` (`components/Navigation.tsx:32`).
- Sandpack bundles its own fonts internally (`node_modules/@codesandbox/sandpack-client/sandpack/static/fonts/{inter,everett,monolisa}*.css`) — loaded by Sandpack's preview iframe, not app styling.

## 11.4 Dark/light mode — ALWAYS dark

- `<html lang="en" className='dark h-full'>` — **hardcoded** at `app/layout.tsx:22` (and dead duplicate `layoutWorkaround.tsx:23`); combined with `darkMode: "class"` in the Tailwind config.
- **No light-mode path anywhere:** zero `dark:` variants in any `.tsx`; zero `light` occurrences in app source; no `setTheme`/`useTheme`/theme toggle (the only `classList`/`documentElement` writes in source are `TransitionLink.tsx:23` adding `page-transition` and `hooks/useDocumentClientSize.ts:13-14` reading `clientWidth/Height`).
- Clerk is also pinned dark: `appearance={{baseTheme: dark}}` from `@clerk/themes` (`app/layout.tsx:3,21`).
- The `prefers-color-scheme: dark` block in globals.css is inert (identical values to the light branch).
- Conclusion: the app renders dark unconditionally; there is no toggle and no light theme to remove.

## 11.5 Design tokens / CSS variables

| Variable | Defined | Used |
|---|---|---|
| `--foreground-rgb` | `app/globals.css:7,14` | `app/globals.css:21` (body color) |
| `--background-start-rgb` | `app/globals.css:8,15` | **never used** (dead) |
| `--background-end-rgb` | `app/globals.css:9,16` | **never used** (dead) |
| `--navbar-height: 3rem` | `components/Navigation.tsx:14` (Tailwind arbitrary-property syntax in a className) | NextUI Navbar internal height var — override documented in §10.8 |

- No other app-level custom properties (grep `--[a-z]` across `app/`+`components/` finds only the above; `constants/presetFiles.ts` contains `rgb(var(` inside **preset bundle code strings** — shipped Sandpack file contents, not app styling).
- Zero `--nextui-*` references in source (§10.8).
- **NextUI theme tokens leaking into app classNames** (`text-default-500`, `from-primary-100/300/400`, `to-primary-400`, `text-tiny`, `shadow-medium`) — documented in §10.8; they die with the plugin and each needs an explicit replacement.

## 11.6 Non-Tailwind styling

### 11.6.1 Inline `style={{…}}` — 16 live usages in TSX

(17th match is a comment: `constants/presetFiles.ts:1707` `// style={{ height: '100vh' }}`.)

| File:line | Element | Style | Purpose |
|---|---|---|---|
| `components/SandEditor.tsx:226` | `SandpackLayout` | `{ borderRadius: '14px', borderWidth: 0 }` | Round the editor to match the `rounded-2xl` (14px) card look |
| `components/SandEditor.tsx:234` | `SandpackFileExplorer` | `{ height: !!height ? sandpackComponentHeight : '100%', flexGrow: 0, width: minWidth }` | Dynamic height from `useDocumentClientSize` (SSR-safe: `height` undefined on server) |
| `components/SandEditor.tsx:250` | `SandpackCodeEditor` (in `ResizablePanel`) | `{ height: …, minHeight: 0 }` | Same dynamic height |
| `components/SandEditor.tsx:263` | `SandpackCodeEditor` (fallback) | `{ height: …, minHeight: 0, flexGrow: 1, flexShrink: 1, width: 'auto', minWidth }` | Mobile layout |
| `components/SandEditor.tsx:281` | `SandpackPreview` | `{ height: … }` | Dynamic height |
| `components/SandEditor.tsx:330` | `SandpackProvider` | `{ display: 'flex', flexDirection: 'column', flexGrow: 1, padding: 16 }` | Page-level flex column |
| `components/SandEditorLoaded.tsx:236` | `SandpackLayout` | `{ borderRadius: '14px', borderWidth: 0, width: '100%' }` | Same as SandEditor:226 + width |
| `components/SandEditorLoaded.tsx:245,261,274,292` | FileExplorer / CodeEditor ×2 / Preview | mirror of `SandEditor.tsx:234,250,263,281` | Same dynamic sizing |
| `components/SandEditorLoaded.tsx:339` | `SandpackProvider` | `{ display: 'flex', flexDirection: 'column', flexGrow: 1, padding: 16 }` | Same as SandEditor:330 |
| `components/ResizablePanel.tsx:55` | `motion.div` (editor column) | `{ width: mWidth, cursor: isDragging ? 'col-resize' : '' }` | `mWidth` is a framer-motion **MotionValue** — width driven by drag, not a static value |
| `components/ResizablePanel.tsx:65` | `motion.div` (drag handle, `w-1` in className) | `{ cursor: 'col-resize', touchAction: 'none' }` | Drag affordance |
| `components/TitleCursor.tsx:52` | per-letter `motion.h1` | `{ opacity, top: 0, left: 0 }` | Animation start state; `animate` then computes px offsets |
| `components/CobbleList.tsx:81` | `motion.div` (card body) | `{ width: 'calc(100% - 12px)' }` | Inset inside the `m-1.5` (6px) margin |
| `components/SandPreview.tsx:33` | `SandpackLayout` | `{ border: 'none' }` | Strip default Sandpack border |

Pattern: Tailwind handles static layout; inline style handles **dynamic** values only (client-measured heights, motion values, `calc()` widths, Sandpack chrome overrides).

### 11.6.2 styled-jsx — only `components/Loader.tsx` (55 lines, full verbatim)

The repo's **only** styled-jsx usage (`<style jsx>` at `Loader.tsx:7`); no other `<style` tags in app source.

```tsx

export default function Loader() {

  return (
    <>
      <span className="loader"></span>
      <style jsx>{`
        .loader {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          display: block;
          margin:15px auto;
          position: relative;
          color: #FFF;
          left: -100px;
          box-sizing: border-box;
          animation: shadowRolling 2s linear infinite;
        }
        
        @keyframes shadowRolling {
          0% {
            box-shadow: 0px 0 rgba(255, 255, 255, 0), 0px 0 rgba(255,   255,      255, 0), 0px 0 rgba(255, 255, 255, 0), 0px 0 rgba (255, 255, 255,      0);
          }
          12% {
            box-shadow: 100px 0 white, 0px 0 rgba(255, 255, 255, 0), 0px  0 rgba     (255, 255, 255, 0), 0px 0 rgba(255, 255, 255, 0);
          }
          25% {
            box-shadow: 110px 0 white, 100px 0 white, 0px 0 rgba(255,   255,      255, 0), 0px 0 rgba(255, 255, 255, 0);
          }
          36% {
            box-shadow: 120px 0 white, 110px 0 white, 100px 0 white, 0px  0 rgba     (255, 255, 255, 0);
          }
          50% {
            box-shadow: 130px 0 white, 120px 0 white, 110px 0 white,  100px 0      white;
          }
          62% {
            box-shadow: 200px 0 rgba(255, 255, 255, 0), 130px 0 white,  120px 0      white, 110px 0 white;
          }
          75% {
            box-shadow: 200px 0 rgba(255, 255, 255, 0), 200px 0 rgba  (255, 255,      255, 0), 130px 0 white, 120px 0 white;
          }
          87% {
            box-shadow: 200px 0 rgba(255, 255, 255, 0), 200px 0 rgba  (255, 255,      255, 0), 200px 0 rgba(255, 255, 255, 0),  130px 0 white;
          }
          100% {
            box-shadow: 200px 0 rgba(255, 255, 255, 0), 200px 0 rgba  (255, 255,      255, 0), 200px 0 rgba(255, 255, 255, 0),  200px 0 rgba(255, 255,     255, 0);
          }
        }


      `}</style>
    </>
  )
}
```

Mechanics: a 10px white dot centered then offset `left: -100px`; `shadowRolling` (2s linear infinite) animates **4 box-shadow offsets** (0px → 100/110/120/130px, then 200px where they go transparent) so up to three trailing white dots appear to the right of the lead dot — a rolling "loading dots" trail.

### 11.6.3 CSS modules / other CSS

- **No CSS modules** in source.
- **Only one source `.css` file: `app/globals.css`.** All other `.css` matches are `.next/` build output and `node_modules/` (Tailwind preflight/utilities, next/font target, Sandpack font css) — not app code.

## 11.7 Styling conventions

**How components style themselves:**

- Plain `className` string literals; **no** `clsx`/`tailwind-merge`/conditional-class helpers. The only dynamic className is a template literal: `AlertMessage.tsx:24` (`alert-${…}`) and `ResizablePanel.tsx:52` (static string built with `{'…'}`).
- **Tailwind + inline `style` mix** is the norm: static layout in className, dynamic values (heights, motion widths, `calc`) in style objects (§11.6.1).
- Arbitrary/opacity-modifier values in active use: `text-white/60` (`CobbleList.tsx:99,134`), `text-white/50` (`CobbleList.tsx:96,131`), `text-slate-300` (`Navigation.tsx:32`), `w-32`/`w-28`/`w-96`/`h-8`/`h-28` (title bars, `TitleCursor.tsx:40`), `--navbar-height:3rem` arbitrary property (`Navigation.tsx:14`), `drop-shadow-sm` (`CobbleList.tsx:96,131`).
- Color palette: black/white base + NextUI **primary-token gradients** (`bg-gradient-to-r from-primary-100 …` — §10.8): `Navigation.tsx:14` (`from-primary-100`), `CobbleList.tsx:80` (`from-primary-100 to-black`), `TitleCursor.tsx:50` (`from-primary-300 to-primary-400` + `bg-clip-text text-transparent` gradient text), `layoutWorkaround.tsx:28` (`from-pink-500 via-red-500 to-yellow-500` — dead file).
- Custom `rounded-2xl` (14px) in: `SandEditor.tsx:292`, `SandEditorLoaded.tsx:303` (framer-motion black cover overlay), `CobbleList.tsx:80`; commented-out `SandPreview.tsx:44`.
- Custom `backdrop-blur-sm` (3px): `CobbleList.tsx:80` only.
- CSS-defined colors `crimson`/`teal`: only in `.alert-error`/`.alert-success` (globals.css).

**Custom screen usage (remember `xs` = 420px, not a default):**

| Breakpoint | Usages |
|---|---|
| `xs:` (420px) | `Navigation.tsx:32` (`hidden xs:block` — brand label appears ≥420px); `SandEditor.tsx:171,192,209,217` (`xs:w-auto`, `xs:ml-3`, `xs:mt-0`); `SandEditorLoaded.tsx:186,207,224` (same set). Pattern: title-bar rows stack on phones, inline from 420px. |
| `sm:` (540px) | `Navigation.tsx:14` (`sm:px-2`), `Navigation.tsx:19` (`sm:flex`), `SandEditor.tsx:170,217`, `SandEditorLoaded.tsx:185`, `CobbleList.tsx:59` (`sm:grid-cols-2`). |
| `md:` (768px) | `SandEditor.tsx:149,170,171`, `SandEditorLoaded.tsx:165,185,186` (title-bar reflow: `md:w-56`, `md:grow-0`, `md:pr-6`, `md:max-w-xs`); `CobbleList.tsx:59` (`md:grid-cols-3`). |
| `lg:` (1024px) | `CobbleList.tsx:59` only — `lg:grid-cols-4`. |

- The responsive collection grid (`CobbleList.tsx:59`): `grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4` — the app's only multi-breakpoint grid.
- `SandEditor.tsx:232` / `SandEditorLoaded.tsx:243` gate the file-explorer layout with a **JS width check** (`width > 768`) rather than a CSS breakpoint — duplicating the `md` threshold in code (client-measured via `useDocumentClientSize`).
- Page-level shells are minimal: `app/template.tsx:8-12` (`w-full flex flex-col` + `#container`), `app/layout.tsx:25` (`h-full`); most route pages (`app/page.tsx`, `app/cairn/page.tsx`, `app/editor/*`, `app/not-found.tsx`) carry **no** classNames — layout is delegated to components.

**Verified dead/inert styling items (for §18):**
1. `.container` rule (globals.css:46-50) — never applied; target element uses `id="container"` (`app/template.tsx:10`), so the `.page-transition` fade is instant, not 250ms-animated.
2. `--background-start-rgb` / `--background-end-rgb` — defined, never consumed.
3. `prefers-color-scheme: dark` block — identical values, no effect.
4. `nextui({prefix: 'cobbles'})` — prefix never used in source (§10.8).

**Verified LIVE:** `Loader.tsx` — imported and rendered in both editors' save buttons: `SandEditor.tsx:14,166` and `SandEditorLoaded.tsx:14,181` (`{!!saved ? <span><Loader />{` `}</span> : 'save cobble'}` — the dot-trail animation shows during the 3s "saved" state).
