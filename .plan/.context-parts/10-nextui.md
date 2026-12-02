# 10. NextUI/HeroUI inventory

**Header note.** The repo uses `@nextui-org/react ^2.1.13` ONLY — **zero `@heroui/*` imports** anywhere (pre-rename). 8 files reference `@nextui-org` (7 TSX + `tailwind.config.js`), 16 distinct symbols. Tailwind plugin: `nextui({ prefix: 'cobbles' })`.

⚠️ **node_modules drift (observation, flag for §18):** committed `package-lock.json` pins `@nextui-org/react 2.1.13` and contains **zero** `@heroui` entries, but the on-disk `node_modules/` contains **no `@nextui-org/` directory at all** and a full set of `@heroui/*` 2.4.x packages (e.g. `@heroui/system 2.4.23`) plus `framer-motion 12.23.24` (package.json says `^10.16.4`). As checked out, `import ... from '@nextui-org/react'` would not resolve — the local install is out of sync with the lockfile. All facts below are from the source code, which targets 2.1.13.

## 10.1 Component table (all 16 symbols)

| Component | Import sites (file:line) | Usages | Props/variants at each usage site |
|---|---|---|---|
| `Button` | `components/CobbleList.tsx:2`, `components/PresetDropdown.tsx:2`, `components/SandEditor.tsx:7`, `components/SandEditorLoaded.tsx:7` | **9** | See §10.2 (exhaustive list) |
| `Card` | `components/CobbleList.tsx:2` | 1 | `CobbleList.tsx:72-77` — `className="w-full cursor-default"`, `isFooterBlurred={true}`, `radius="lg"` |
| `CardFooter` | `components/CobbleList.tsx:2` | **0 — imported, never used** | (dead import; see §10.6) |
| `Chip` | `components/CobbleList.tsx:2` | 2 | `CobbleList.tsx:97-106` and `:132-141` — `classNames={{content: " text-tiny text-white/60"}}`, `radius="full"`, `size="sm"`, `variant="flat"`; children = `{cobble.preset}` |
| `Dropdown` | `components/PresetDropdown.tsx:2` | 1 | `PresetDropdown.tsx:36` — no props |
| `DropdownTrigger` | `components/PresetDropdown.tsx:2` | 1 | `PresetDropdown.tsx:37` — no props (wraps the trigger Button) |
| `DropdownMenu` | `components/PresetDropdown.tsx:2` | 1 | `PresetDropdown.tsx:47` — `aria-label="Select preset"`, `items={options}`, `onAction={onSelect}`; render-prop children |
| `DropdownItem` | `components/PresetDropdown.tsx:2` | 1 | `PresetDropdown.tsx:49-53` — `key={(item as Option).name}`; children = preset name (text only, **no icons**) |
| `Input` | `components/SandEditor.tsx:7`, `components/SandEditorLoaded.tsx:7` | **4** | See §10.2 |
| `Link` | `components/Navigation.tsx:3` | **0 — imported, never used** | All 3 nav items use `TransitionLink` (`Navigation.tsx:21,24,27`), not NextUI `Link` (dead import) |
| `Navbar` | `components/Navigation.tsx:3` | 1 | `Navigation.tsx:13-18` — `className="--navbar-height:3rem bg-gradient-to-r from-primary-100 sm:px-2"`, `position="static"`, `isBlurred={true}`, `maxWidth="full"` |
| `NavbarContent` | `components/Navigation.tsx:3` | 2 | `Navigation.tsx:19` — `className="sm:flex gap-4"`, `justify="start"`; `Navigation.tsx:30` — `justify="end"` |
| `NavbarItem` | `components/Navigation.tsx:3` | 3 | `Navigation.tsx:20, 23, 26` — no props; each wraps a `TransitionLink` (Home / Editor / Collection) |
| `Tabs` | `components/FileTabs.tsx:2` | 1 | `FileTabs.tsx:19-26` — `classNames={{panel:'flex flex-col grow', tabList:'px-0'}}`, `size="sm"`, `variant="underlined"` — **DEAD FILE, no importers** |
| `Tab` | `components/FileTabs.tsx:2` | 1 | `FileTabs.tsx:30` — `key={index} title={item.title}` — **DEAD FILE, no importers** |
| `NextUIProvider` | `app/providers.tsx:3` | 1 | `app/providers.tsx:7` — `className="h-full w-full flex"`, no `theme` prop |

## 10.2 Button — every instance (9)

| # | File:line | Exact props | Notes |
|---|---|---|---|
| 1 | `components/CobbleList.tsx:108-115` | `className="px-4 w-full mt-auto"` `color="danger"` `onClick={() => onClickDeleteCobble(cobble._id)}` `radius="full"` `variant="ghost"` `size="sm"` | text `delete`; signed-in card only |
| 2 | `components/CobbleList.tsx:120-126` | `className="px-4 w-full"` `color="primary"` `radius="full"` `variant="ghost"` `size="sm"` | text `open`; wrapped in next/link `<Link className="w-full mt-3" href={'/editor/' + cobble._id}>` |
| 3 | `components/PresetDropdown.tsx:38-45` | `className="opacity-65"` `variant="flat"` `size="sm"` `radius="full"` | text `{!!selected ? selected : 'Select preset'}`; the DropdownTrigger button |
| 4 | `components/SandEditor.tsx:158-166` | `className="px-4"` `color="primary"` `onClick={saveCobble}` `radius="full"` `variant="flat"` `size="sm"` `disabled={saved}` | text `{!!saved ? <span><Loader />{` `}</span> : 'save cobble'}`; **nested inside `Input endContent`** (L157) |
| 5 | `components/SandEditor.tsx:197-204` | `className="px-6 opacity-90"` `color="danger"` `onClick={() => deleteActiveFile()}` `radius="full"` `variant="ghost"` `size="sm"` | text `delete active file`; in AnimatePresence "viewer" slot |
| 6 | `components/SandEditor.tsx:208-215` | `className="ml-0 xs:ml-3 mt-3 xs:mt-0 px-6 w-32"` `color="default"` `onClick={showNewFileInput ? saveNewFile : addNewFile}` `radius="full"` `variant="ghost"` `size="sm"` | text `{showNewFileInput ? 'save new file' : 'add new file'}` |
| 7 | `components/SandEditorLoaded.tsx:174-181` | `color="primary"` `onClick={saveCobble}` `radius="full"` `variant="flat"` `size="sm"` `disabled={saved}` | **no `className`** (differs from #4); text as #4; nested in `Input endContent` (L173) |
| 8 | `components/SandEditorLoaded.tsx:212-219` | `className="px-6 opacity-90"` `color="danger"` `onClick={() => deleteActiveFile()}` `radius="full"` `variant="ghost"` `size="sm"` | text `delete active file` |
| 9 | `components/SandEditorLoaded.tsx:223-230` | `className="ml-0 xs:ml-3 mt-3 xs:mt-0 px-6 w-32"` `color="default"` `onClick={showNewFileInput ? saveNewFile : addNewFile}` `radius="full"` `variant="ghost"` `size="sm"` | text as #6 |

Prop vocabulary in play: `color` ∈ {`primary`, `danger`, `default`}; `variant` ∈ {`flat`, `ghost`}; `size="sm"` (all 9); `radius="full"` (all 9); `disabled` (2: #4, #7); `onClick` (8 — #2 has none, it's the link); `className` (8 — #7 has none). No `isLoading`, `auto`, `isIconOnly`, `startContent`/`endContent` on Button, no `as` prop anywhere.

## 10.3 Input — every instance (4)

| # | File:line | Exact props | Notes |
|---|---|---|---|
| 1 | `components/SandEditor.tsx:150-168` | `color="primary"` `radius="full"` `size="md"` `value={title}` `placeholder="new cobble"` `onValueChange={(title: string) => setTitle(title)}` `endContent={<Button …>}` (the save button, #4 above) | title input, controlled |
| 2 | `components/SandEditor.tsx:179-189` | `className="text-default-500"` `color="default"` `radius="full"` `size="sm"` `value={newFileName}` `placeholder="newFileName.txt"` `onValueChange={(newName: string) => setNewFileName(newName)}` `variant="bordered"` `disabled={!showNewFileInput}` | new-file input; `text-default-500` is a **NextUI theme token** (see §10.5) |
| 3 | `components/SandEditorLoaded.tsx:166-183` | `color="primary"` `radius="full"` `size="md"` `value={title}` `placeholder="new cobble"` `onValueChange={(title: string) => setTitle(title)}` `endContent={<Button …>}` (#7 above) | title input, controlled |
| 4 | `components/SandEditorLoaded.tsx:194-204` | `className="text-default-500"` `color="default"` `radius="full"` `size="sm"` `value={newFileName}` `placeholder="newFileName.txt"` `onValueChange={(newName: string) => setNewFileName(newName)}` `variant="bordered"` `disabled={!showNewFileInput}` | new-file input |

Vocabulary: `color` ∈ {`primary`, `default`}; `size` ∈ {`md` (titles), `sm` (new-file)}; `radius="full"` (all); `variant="bordered"` (only #2/#4); `disabled` (only #2/#4); `endContent` (only #1/#3); `value`+`onValueChange` controlled (all). No `label`, `placeholder` icons, `clearButton`, `errorMessage`, `isRequired`, `type="password"` etc.

## 10.4 Dropdown, Navbar, Card/Chip, Tabs structures

**Dropdown — `components/PresetDropdown.tsx:36-56` (full structure):**
`<Dropdown>` → `<DropdownTrigger>` → trigger `Button` (#3 above) → `</DropdownTrigger>`; `<DropdownMenu aria-label="Select preset" items={options} onAction={onSelect}>` → render-prop `(item) => <DropdownItem key={(item as Option).name}>{(item as Option).name}</DropdownItem>`. `items` = 11 preset names from `constants/presets.ts` (mapped at `PresetDropdown.tsx:23-30` to `{id, name}` options). Items render **text only — no icons**. `onAction` receives the selected item; wired to `onChangePreset` → `setPreset` in `SandEditor.tsx:323-325` / `SandEditorLoaded.tsx:332-334` (preset switch replaces the whole Sandpack file tree — see 06b). Dropdown open/close state is fully internal to NextUI.

**Navbar — `components/Navigation.tsx:13-34`:** `<Navbar className="--navbar-height:3rem bg-gradient-to-r from-primary-100 sm:px-2" position="static" isBlurred={true} maxWidth="full">` → `<NavbarContent className="sm:flex gap-4" justify="start">` with 3 × `<NavbarItem>` wrapping `TransitionLink` (Home `:21`, Editor `:24`, Collection `:27`) → `<NavbarContent justify="end">` with `{!!isLoaded && !!user && <UserButton afterSignOutUrl='/' />}` (Clerk) + `<p className="hidden xs:block font-bold text-slate-300 pt-1">COBBLES</p>`. **No `NavbarMenu`/`NavbarMenuItem`/`isMenuOpen`** — no responsive mobile menu; the only responsive behavior is `sm:flex` on the left content and `hidden xs:block` on the brand text.

**Card/Chip — `components/CobbleList.tsx:72-152`:** `<Card className="w-full cursor-default" isFooterBlurred={true} radius="lg">` → (a) `motion.div` overlay (L79-144, absolute bottom, gradient `from-primary-100 to-black`, `shadow-medium`, `backdrop-blur-sm`) containing title `h4` + `Chip` (#preset label) and, signed-in only, the delete `Button` (#1) + link-wrapped open `Button` (#2); (b) `<SandPreview cobble={cobble} disabled={true} />` (L147-150). `isFooterBlurred` is **inert here** because no `<CardFooter>` is rendered (dead import at `:2`).

**Tabs/Tab — `components/FileTabs.tsx:19-36` (DEAD):** `<Tabs classNames={{panel:'flex flex-col grow', tabList:'px-0'}} size="sm" variant="underlined">` → `{files.map(item => <Tab key={index} title={item.title}>{item.content}</Tab>)}`. **FileTabs has zero importers anywhere in the repo** (verified against 00-inventory §2 and a repo-wide grep) — it is dead code; nothing to reimplement, just delete the file.

## 10.5 Provider & theme setup

**`app/providers.tsx` (11 lines, full verbatim):**
```tsx
'use client'

import { NextUIProvider } from '@nextui-org/react';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NextUIProvider className="h-full w-full flex">
        {children}
    </NextUIProvider>
  )
}
```
Placement: `app/layout.tsx:6` imports `Providers` from `./providers`; `app/layout.tsx:21-32` renders `<ClerkProvider appearance={{baseTheme: dark}}>` → `<html lang="en" className='dark h-full'>` → `<body className={inter.className + ' h-full'}>` → `<Providers>` (L26) → `{children}`. `NextUIProvider` receives **no `theme` prop** — dark mode comes solely from the `dark` class on `<html>` (L22) + `darkMode: "class"` in the Tailwind config.

**`tailwind.config.js` (31 lines):**
- L1: `import {nextui} from "@nextui-org/react";`
- L5-10 content globs: `./pages/**/*.{js,ts,jsx,tsx,mdx}`, `./components/**/*`, `./app/**/*`, and L9 `./node_modules/@nextui-org/theme/dist/**/*.{js,ts,jsx,tsx}` (required so NextUI's theme-generated utility classes are emitted).
- L12-17 custom screens: `xs: 420px`, `sm: 540px`, `md: 768px`, `lg: 1024px` (non-standard — `xs`/`sm`/`md` are app overrides).
- L18-25 extends: `borderRadius.2xl: 14px`, `backdropBlur.sm: 3px`.
- L27: `darkMode: "class"`.
- L28-30: `plugins: [nextui({ prefix: 'cobbles' })]` — prefix is set but **never used** (zero `cobbles-*` classes in source, see §10.6).

**Theme customization: none.** No `createTheme` call anywhere (grep: 0 matches), no `NextUIProvider theme=` prop, no theme file. The app relies entirely on NextUI's default theme tokens (dark palette via `.dark`).

## 10.6 Hooks

**None.** Grep for `useDisclosure|useTooltip|usePopover|useOverlay|useListbox|useForm|usePagination|useImage|useAnimatedList|useAccordion|useBreadcrumbs|useCheckbox|useToggle` across `*.{ts,tsx}`: **zero matches**. All 16 imported symbols are components; no `@nextui-org/react` hooks are used.

## 10.7 Behavior-heavy components — what a custom Tailwind replacement must reimplement

| Component | Behavior the app currently relies on (from NextUI internals) |
|---|---|
| **Dropdown** (`PresetDropdown.tsx:36-56`) | The **only** behavior-heavy widget in use. NextUI provides: internal open/close state; menu rendered as a **portal** (overlay outside the trigger's DOM subtree, so it escapes `overflow`/`z-index` contexts); **keyboard navigation** (ArrowUp/Down, Home/End, Escape to close); **ARIA roles** (`role="menu"`/`role="menuitem"`, `aria-label` on the menu — the app passes `aria-label="Select preset"` at L47); close-on-outside-click; `items`+render-prop + `onAction` selection API. A custom version needs: controlled `isOpen` state, absolutely-positioned (or portaled) menu, focus management (move focus into menu, trap/return on close), arrow-key + Escape handling, `aria-expanded`/`aria-haspopup` on the trigger button, outside-click listener. The app passes no open/close props — everything is internal. |
| **Navbar** (`Navigation.tsx:13-34`) | Used in its **simplest configuration**: `position="static"` (no sticky/fixed behavior needed), `isBlurred={true}` (backdrop-blur), `maxWidth="full"`, `--navbar-height:3rem` height override. No `NavbarMenu`, no mobile toggle, no scroll behavior. A custom replacement is a plain `flex` header row with `backdrop-blur` + gradient + fixed height. Trivial. |
| **Modal** | **Not used** — verified: zero `Modal` imports in the repo (the only grep hits for the word are false positives inside `useSelectedLayoutSegment`/`onSelect`/`querySelector` identifiers). Nothing to reimplement. (Also verified unused: `Divider`, `Popover`, `Tooltip`, `Avatar`, `Select`, `Spinner`.) |
| **Tabs** (`FileTabs.tsx`) | **Dead file — no importers.** If it were alive, a custom replacement would need controlled `selectedKey`, arrow-key nav between tabs, ARIA `tablist`/`tab`/`tabpanel`. As it stands: delete the file, no reimplementation. |
| **Input** (4 sites, §10.3) | Controlled `value`/`onValueChange` (app-side state already exists), **focus ring** styling, `disabled` state, and the **`endContent` slot** (title inputs embed the save `Button` inside the input's right edge — L157/L173). A custom `<input>` needs: rounded-full pill styling, focus ring, disabled dimming, and an absolutely-positioned right slot for the save button (with matching right padding). No label/error/required behavior is used. |
| **framer-motion note** | `framer-motion ^10.16.4` is a **direct app dependency** used in 4 files (`CobbleList.tsx:6`, `SandEditor.tsx:8`, `SandEditorLoaded.tsx:8`, `TitleCursor.tsx:3` — `motion.div`, `AnimatePresence`, `Variants`). It is also a dependency of NextUI 2.x (used internally by Modal/Drawer/Accordion/Lightbox — **none of which are used here**); none of the 16 in-use components rely on framer-motion for their own animations (Dropdown/Navbar/Tabs/Chip/Button/Card/Input animate via CSS transitions). framer-motion therefore stays in `package.json` after NextUI removal. (Note: on-disk node_modules currently has framer-motion 12.23.24 — see header drift note.) |

## 10.8 Direct NextUI class / CSS variable / API references

Grep results across source (`*.{ts,tsx,js,jsx,css}`, excluding node_modules/.next):

| Pattern | Result |
|---|---|
| `--nextui-*` CSS variables | **Zero matches** in source |
| `rgb(var(` | Only the **app's own** create-next-app variables: `app/globals.css:21` (`rgb(var(--foreground-rgb))`, defined `:7-9`/`:14-16`) and `constants/presetFiles.ts:542,546,548,764` (inside preset bundle code strings — shipped as Sandpack file contents, not app styling). **No NextUI CSS vars referenced directly.** |
| `cobbles-` prefixed classes (the configured Tailwind prefix) | **Zero matches** in any TSX/JS/CSS — the prefix is set but never used |
| NextUI **internal** CSS var override | `Navigation.tsx:14` — `className="--navbar-height:3rem …"` (sets the Navbar's internal height variable via Tailwind arbitrary property syntax) |
| Tailwind utilities that **only exist because of the `nextui()` plugin** (theme tokens) | `text-default-500` — `SandEditor.tsx:180`, `SandEditorLoaded.tsx:195`; `from-primary-100` — `Navigation.tsx:14`, `CobbleList.tsx:80`; `from-primary-300 to-primary-400` — `TitleCursor.tsx:50`; `text-tiny` — `CobbleList.tsx:99, 134`; `shadow-medium` — `CobbleList.tsx:80`. These classes will stop being generated once the plugin is removed — each needs an explicit replacement. (`backdrop-blur-sm` at `CobbleList.tsx:80` is the app's own custom extension, `tailwind.config.js:22-24`, not a NextUI default.) |
| `classNames` prop (NextUI's per-part class API) | Exactly **3** usages: `FileTabs.tsx:20-23` — `{panel:'flex flex-col grow', tabList:'px-0'}` (dead file); `CobbleList.tsx:98-100` — `{content: " text-tiny text-white/60"}`; `CobbleList.tsx:133-135` — `{content: " text-tiny text-white/60"}` |

**Dead imports** (imported, never referenced in JSX): `CardFooter` (`CobbleList.tsx:2`) and `Link` (`Navigation.tsx:3`). Removing them is part of the replacement.

## 10.9 Suggested replacement order (simplest → hardest, based on actual code)

| # | Component | What's involved |
|---|---|---|
| 1 | **Chip** (2 sites, `CobbleList.tsx:97,132`) | Static pill: `rounded-full` + small flat bg + `text-tiny`-equivalent text size; fold the `classNames.content` values (`text-tiny text-white/60`) into the class list |
| 2 | **Button** (9 sites, §10.2) | Static + focus ring; map 3 colors (primary/danger/default) × 2 variants (flat/ghost) × `radius="full"` × `size="sm"`; handle `disabled` (2 sites) and the 2 buttons nested inside `Input endContent` (must move with the Input replacement) |
| 3 | **Card** (1 site, `CobbleList.tsx:72`) | Container: bordered box, `radius="lg"`, dark bg; `isFooterBlurred` is inert (no `<CardFooter>` rendered) — drop it |
| 4 | **Input** (4 sites, §10.3) | Pill `<input>` + focus ring + `disabled` dimming + **`endContent` slot** (save button inside title inputs) |
| 5 | **Link** (`Navigation.tsx:3`) | **Trivial: delete the dead import** — zero usages |
| 6 | **CardFooter** (`CobbleList.tsx:2`) | **Trivial: delete the dead import** — zero usages |
| 7 | **Navbar trio** (`Navigation.tsx:13-33`) | Static-position flex header: `h-12` (replaces `--navbar-height:3rem`), `backdrop-blur` (replaces `isBlurred`), gradient bg, `NavbarContent` justify start/end → flex rows, `NavbarItem` → plain wrappers; no responsive menu to rebuild (`NavbarMenu` not used — verified) |
| 8 | **Dropdown** (`PresetDropdown.tsx:36-56`) | **Hardest**: internal `isOpen` state, portal/absolute menu, focus management + keyboard nav (arrows/Escape), ARIA menu roles, outside-click close, `items`/`onAction` selection API replacement |
| 9 | **Tabs/Tab** (`FileTabs.tsx`) | **Dead file, no importers — just delete it**; nothing to reimplement |
| 10 | **NextUIProvider** (`app/providers.tsx`) | Remove the provider: `Providers` becomes a plain wrapper (or delete it and inline `className="h-full w-full flex"` in `layout.tsx:26`); then drop the `nextui()` plugin + theme content glob from `tailwind.config.js`, and replace the 7 NextUI-token utilities listed in §10.8 with explicit Tailwind values |

Note: **Divider is not used** (verified — no import), so it does not appear in the order.
