# 00 — Discovery & Inventory (working notes, not part of context.md)

Project root: `/Users/me/Documents/deepseek-harness/cobbles/cobble2` — branch `main`.
Generated: 2026-11-27. All paths below are relative to the project root.

## Exclusions & notes on omitted files

- `node_modules/` (620 MB), `.next/` (291 MB build output), `.git/` — excluded entirely.
- `package-lock.json` (313 KB lockfile) — excluded from line counts; package versions recorded in §5.
- `.DS_Store` — excluded.
- Binaries / large assets (existence noted, no line counts):
  - `app/favicon.ico` (28 KB)
  - `public/img/pf/icon/{fog,rain,snow,sun}-icon.png` (4 files, 4 KB each)
  - `public/img/pf/weather/{fog,rain,snow,sun}.png` (4 files, 8–48 KB)
  - `public/img/pf/work/**` — 39 image files (jpg/JPG/png), incl. `oldportfo/` (6), `rdlc/` (16), `scan-*` (9), `salon-*` (5), `artwork-*` (3). Largest: `scan-noise-bn.jpg` (1.6 MB), `scan-noise.jpg` (1.4 MB).
  - `public/next.svg`, `public/vercel.svg` (0 lines each — single-line SVGs)
- `public/` totals ~7.8 MB, dominated by the 47 images under `public/img/pf/`.
- Total files tracked (excl. node_modules/.next/.git/lockfile/.DS_Store): **103** (55 text + 48 binary assets).

## 1. Full file list with line counts, grouped by top-level folder

### Root (12 files)
| File | Lines |
|---|---|
| `.env.local` | 9 |
| `.eslintrc.json` | 3 |
| `.gitignore` | 35 |
| `PLAN.md` | 38 |
| `README.md` | 12 |
| `middleware.ts` | 16 |
| `next-env.d.ts` | 7 |
| `next.config.js` | 4 |
| `package.json` | 35 |
| `postcss.config.js` | 6 |
| `tailwind.config.js` | 31 |
| `tsconfig.json` | 28 |

### `app/` (14 files)
| File | Lines |
|---|---|
| `app/ClientLayout.tsx` | 44 |
| `app/cairn/page.tsx` | 27 |
| `app/editor/[id]/page.tsx` | 25 |
| `app/editor/page.tsx` | 9 |
| `app/favicon.ico` | (binary, 28 KB) |
| `app/globals.css` | 54 |
| `app/layout.tsx` | 34 |
| `app/layoutWorkaround.tsx` | 42 |
| `app/not-found.tsx` | 9 |
| `app/page.tsx` | 16 |
| `app/providers.tsx` | 11 |
| `app/sign-in/[[...sign-in]]/page.tsx` | 8 |
| `app/sign-up/[[...sign-up]]/page.tsx` | 8 |
| `app/template.tsx` | 16 |

### `components/` (12 files)
| File | Lines |
|---|---|
| `components/AlertMessage.tsx` | 30 |
| `components/CobbleList.tsx` | 160 |
| `components/FileTabs.tsx` | 38 |
| `components/FrozenRouter.tsx` | 13 |
| `components/Loader.tsx` | 55 |
| `components/Navigation.tsx` | 36 |
| `components/PageTransition.tsx` | 44 |
| `components/PresetDropdown.tsx` | 61 |
| `components/ResizablePanel.tsx` | 84 |
| `components/SandEditor.tsx` | 356 |
| `components/SandEditorLoaded.tsx` | 367 |
| `components/SandPreview.tsx` | 49 |
| `components/TitleCursor.tsx` | 75 |
| `components/TransitionLink.tsx` | 36 |

(12 .tsx files listed above; `components/` has no subdirectories.)

### `constants/` (3 files)
| File | Lines |
|---|---|
| `constants/languageOptions.ts` | 132 |
| `constants/presetFiles.ts` | 1888 |
| `constants/presets.ts` | 107 |

### `hooks/` (4 files)
| File | Lines |
|---|---|
| `hooks/useDocumentClientSize.ts` | 38 |
| `hooks/useKeyPress.ts` | 33 |
| `hooks/useMouse.ts` | 66 |
| `hooks/useWindowSize.ts` | 37 |

### `lib/` (4 files)
| File | Lines |
|---|---|
| `lib/deleteCobble.ts` | 22 |
| `lib/getCobble.ts` | 19 |
| `lib/getCobbles.ts` | 16 |
| `lib/mongodb.ts` | 33 |

### `pages/` (5 files — all API routes, legacy Pages Router)
| File | Lines |
|---|---|
| `pages/api/addCobble.js` | 21 |
| `pages/api/deleteCobble.js` | 19 |
| `pages/api/editCobble.js` | 32 |
| `pages/api/getCobble.js` | 19 |
| `pages/api/getCobbles.js` | 14 |

### `public/` (49 files)
| File | Lines |
|---|---|
| `public/next.svg` | 0 |
| `public/vercel.svg` | 0 |
| `public/img/pf/icon/fog-icon.png` | (binary) |
| `public/img/pf/icon/rain-icon.png` | (binary) |
| `public/img/pf/icon/snow-icon.png` | (binary) |
| `public/img/pf/icon/sun-icon.png` | (binary) |
| `public/img/pf/weather/fog.png` | (binary) |
| `public/img/pf/weather/rain.png` | (binary) |
| `public/img/pf/weather/snow.png` | (binary) |
| `public/img/pf/weather/sun.png` | (binary) |
| `public/img/pf/work/artwork-away.jpg` | (binary) |
| `public/img/pf/work/artwork-crypt.jpg` | (binary) |
| `public/img/pf/work/artwork-notimeto.jpg` | (binary) |
| `public/img/pf/work/oldportfo/cv.jpg` | (binary) |
| `public/img/pf/work/oldportfo/lm.jpg` | (binary) |
| `public/img/pf/work/oldportfo/screenshot-desk.jpg` | (binary) |
| `public/img/pf/work/oldportfo/screenshot-mobile.png` | (binary) |
| `public/img/pf/work/oldportfo/visitcard-recto.jpg` | (binary) |
| `public/img/pf/work/oldportfo/visitcard-verso.jpg` | (binary) |
| `public/img/pf/work/rdlc/rdlc-bright.jpg` | (binary) |
| `public/img/pf/work/rdlc/rdlc-dark-about.jpg` | (binary) |
| `public/img/pf/work/rdlc/rdlc-dark-contact.jpg` | (binary) |
| `public/img/pf/work/rdlc/rdlc-dark-home.jpg` | (binary) |
| `public/img/pf/work/rdlc/rdlc-dark-story.jpg` | (binary) |
| `public/img/pf/work/rdlc/rdlc-light-about.jpg` | (binary) |
| `public/img/pf/work/rdlc/rdlc-light-contact.jpg` | (binary) |
| `public/img/pf/work/rdlc/rdlc-light-home.jpg` | (binary) |
| `public/img/pf/work/rdlc/rdlc-light-story.jpg` | (binary) |
| `public/img/pf/work/rdlc/rdlc-logo-search-1.jpg` | (binary) |
| `public/img/pf/work/rdlc/rdlc-logo-search-2.jpg` | (binary) |
| `public/img/pf/work/rdlc/rdlc-logo-search-3.jpg` | (binary) |
| `public/img/pf/work/rdlc/rdlc-pastel.jpg` | (binary) |
| `public/img/pf/work/rdlc/rdlc-warm.jpg` | (binary) |
| `public/img/pf/work/rdlc/rdlc_button.jpg` | (binary) |
| `public/img/pf/work/salon-maserati-detail.jpg` | (binary) |
| `public/img/pf/work/salon-maserati.jpg` | (binary) |
| `public/img/pf/work/salon-mazda.JPG` | (binary) |
| `public/img/pf/work/salon-mustang.jpg` | (binary) |
| `public/img/pf/work/salon-website.jpg` | (binary) |
| `public/img/pf/work/scan-egon.jpg` | (binary) |
| `public/img/pf/work/scan-elena.jpg` | (binary) |
| `public/img/pf/work/scan-eyes.jpg` | (binary) |
| `public/img/pf/work/scan-googlemap.jpg` | (binary) |
| `public/img/pf/work/scan-gradient.jpg` | (binary) |
| `public/img/pf/work/scan-maya.jpg` | (binary) |
| `public/img/pf/work/scan-noise-bn.jpg` | (binary, 1.6 MB) |
| `public/img/pf/work/scan-noise.jpg` | (binary, 1.4 MB) |
| `public/img/pf/work/scan-texture.jpg` | (binary) |

## 2. Files importing `@nextui-org/*` or `@heroui/*`

`@heroui/*`: **no imports anywhere** (zero matches project-wide).

`@nextui-org/react` — 8 files (7 TSX + 1 config):

| File | Line | Named imports |
|---|---|---|
| `app/providers.tsx` | 3 | `NextUIProvider` |
| `components/CobbleList.tsx` | 2 | `Button, Card, CardFooter, Chip` |
| `components/FileTabs.tsx` | 2 | `Tabs, Tab` |
| `components/Navigation.tsx` | 3 | `Link, Navbar, NavbarContent, NavbarItem` |
| `components/PresetDropdown.tsx` | 2 | `Dropdown, DropdownTrigger, DropdownMenu, DropdownItem, Button` |
| `components/SandEditor.tsx` | 7 | `Button, Input` |
| `components/SandEditorLoaded.tsx` | 7 | `Button, Input` |
| `tailwind.config.js` | 1, 9 | `nextui` (plugin); content glob `./node_modules/@nextui-org/theme/dist/**/*.{js,ts,jsx,tsx}` |

NextUI component inventory across the app: Button, Card, CardFooter, Chip, Dropdown, DropdownTrigger, DropdownMenu, DropdownItem, Input, Link, Navbar, NavbarContent, NavbarItem, Tabs, Tab, NextUIProvider.

## 3. Files importing `@clerk/*`

9 files (all `@clerk/nextjs`; two also use `@clerk/themes`). No file imports `@clerk/clerk-react` directly (it is a transitive dependency of `@clerk/nextjs`).

| File | Line | Package | Named imports |
|---|---|---|---|
| `middleware.ts` | 1 | `@clerk/nextjs` | `authMiddleware` |
| `app/layout.tsx` | 2 | `@clerk/nextjs` | `ClerkProvider` |
| `app/layout.tsx` | 3 | `@clerk/themes` | `dark` |
| `app/layoutWorkaround.tsx` | 6 | `@clerk/nextjs` | `ClerkProvider` |
| `app/layoutWorkaround.tsx` | 7 | `@clerk/themes` | `dark` |
| `app/sign-in/[[...sign-in]]/page.tsx` | 1 | `@clerk/nextjs` | `SignIn` |
| `app/sign-up/[[...sign-up]]/page.tsx` | 1 | `@clerk/nextjs` | `SignUp` |
| `components/Navigation.tsx` | 2 | `@clerk/nextjs` | `UserButton, useUser` |
| `components/CobbleList.tsx` | 8 | `@clerk/nextjs` | `useUser` |
| `components/SandEditor.tsx` | 10 | `@clerk/nextjs` | `useUser` |
| `components/SandEditorLoaded.tsx` | 10 | `@clerk/nextjs` | `useUser` |

Clerk symbol inventory: `authMiddleware`, `ClerkProvider`, `SignIn`, `SignUp`, `UserButton`, `useUser`, `dark` (theme).

## 4. Files importing `@codesandbox/sandpack-*`

4 files:

| File | Line | Package | Named imports |
|---|---|---|---|
| `components/SandEditor.tsx` | 3 | `@codesandbox/sandpack-react` | `SandpackCodeEditor, SandpackConsole, SandpackFile, SandpackFileExplorer, SandpackFiles, SandpackLayout, SandpackPreview, SandpackProvider, useSandpack` |
| `components/SandEditor.tsx` | 4 | `@codesandbox/sandpack-themes` | `nightOwl` |
| `components/SandEditorLoaded.tsx` | 3 | `@codesandbox/sandpack-react` | `Sandpack, SandpackCodeEditor, SandpackConsole, SandpackFileExplorer, SandpackFiles, SandpackLayout, SandpackPreview, SandpackProvider, useSandpack` |
| `components/SandEditorLoaded.tsx` | 4 | `@codesandbox/sandpack-themes` | `nightOwl` |
| `components/SandPreview.tsx` | 2 | `@codesandbox/sandpack-react` | `SandpackFiles, SandpackLayout, SandpackPreview, SandpackProvider` |
| `constants/presets.ts` | 1 | `@codesandbox/sandpack-react/types` | `SandpackPredefinedTemplate` |

## 5. Summary counts & guidance for later steps

- **8 files** import `@nextui-org/react` (Section 10 can be one batch; total NextUI surface is small: 16 distinct symbols).
- **0 files** import `@heroui/*` — note this in Section 10 (repo is pre-HeroUI-rename; NextUI 2.1.13).
- **9 files** import `@clerk/*` (Section 8 auth: layout + layoutWorkaround + middleware + 2 auth pages + 4 components).
- **4 files** import `@codesandbox/sandpack-*` (Section 6 editor core: SandEditor.tsx 356 lines, SandEditorLoaded.tsx 367 lines, SandPreview.tsx 49 lines, constants/presets.ts 107 lines).
- Largest source files (read fully, may need care): `constants/presetFiles.ts` (1888 lines — likely generated preset file contents; skim head/tail), `components/SandEditorLoaded.tsx` (367), `components/SandEditor.tsx` (356), `components/CobbleList.tsx` (160), `constants/languageOptions.ts` (132), `constants/presets.ts` (107).
- `components/` is modest (12 files, ~1369 lines total) — no split needed for Section 12a.
- Structural notes: App Router pages live in `app/` (routes: `/`, `/cairn`, `/editor`, `/editor/[id]`, `/sign-in`, `/sign-up`, not-found); **API routes are legacy Pages Router** in `pages/api/` (5 JS files: addCobble, editCobble, getCobble, getCobbles, deleteCobble). `lib/` (TS) holds MongoDB access + cobble CRUD helpers used by those API routes.
- `app/layout.tsx` (34 lines) vs `app/layoutWorkaround.tsx` (42 lines): two near-duplicate root layouts both mounting `ClerkProvider` — investigate which is actually used (possible dead code; flag in Section 18).
- `middleware.ts` (16 lines) at root: Clerk `authMiddleware`.
- `.env.local` env var NAMES (values omitted per rules): `MONGODB_URI`, `COBBLES_API_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_SIGN_IN_URI`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, `NEXI_PUBLIC_CLERK_AFTER_SIGN_IN_URL` (⚠️ typo — `NEXI` not `NEXT`), `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL`.
- Declared dependencies (`package.json`): `@clerk/nextjs ^4.29.6`, `@clerk/themes ^1.7.9`, `@codesandbox/sandpack-react ^2.0.22`, `@codesandbox/sandpack-themes ^2.0.21`, `@nextui-org/react ^2.1.13`, `@vercel/analytics ^1.3.1`, `autoprefixer 10.4.15`, `framer-motion ^10.16.4`, `mongodb ^6.1.0`, `next ^14.1.0`, `postcss ^8.4.30`, `react ^18.2.0`, `react-dom ^18.2.0`, `tailwindcss ^3.4.3`, `typescript 5.2.2`; dev: `@types/node 20.5.9`, `@types/react ^18.2.21`, `@types/react-dom ^18.2.7`, `eslint 8.48.0`, `eslint-config-next ^14.1.0`.
- Scripts: `dev` (next dev), `build` (next build), `start` (next start), `lint` (next lint). No test script.
