# 6b. Editor architecture — SandEditor & SandEditorLoaded

Scope: `components/SandEditor.tsx` (356 lines, read in full) and `components/SandEditorLoaded.tsx` (367 lines, read in full), plus skims of their small dependencies: `hooks/useWindowSize.ts` (37), `hooks/useDocumentClientSize.ts` (38), `components/ResizablePanel.tsx` (84), `components/PresetDropdown.tsx` (61), `components/Loader.tsx` (55), `components/AlertMessage.tsx` (30), `app/editor/page.tsx` (9), `app/editor/[id]/page.tsx` (25), `lib/getCobble.ts` (19). Presets, `presetFiles`, and `SandPreview` are documented in **6a** and are referenced here, not repeated.

The two files are ~90% line-for-line duplicates. The only structural difference: `SandEditorLoaded` additionally receives a saved `cobble: CobbleServer` prop, seeds state from it, and POSTs to `/api/editCobble?id=`. A unified walkthrough follows; per-file line numbers are given as `SE:line` / `SEL:line`.

---

## 1. Shared architecture

### 1.1 Component shape & Sandpack nesting

Both files have the same two-component split:

- **Outer default export** (`SandEditor` SE:320–355 / `SandEditorLoaded` SEL:329–366): owns the `preset` state, defines `onChangePreset`, and renders `SandpackProvider` (all provider props derive from `preset` + the preset table from 6a).
- **Inner `SandLayout`** (SE:46–316 / SEL:60–326): consumes `useSandpack()`, renders the UI chrome (title input, file controls, preset dropdown) plus the `SandpackLayout` tree, and owns the save flow.

Sandpack nesting (identical in both):

```
SandpackProvider            (SE:329 / SEL:338)
└── SandLayout              (SE:350 / SEL:359)
    ├── <div ref={lazyAnchorRef}>       (SE:143 / SEL:159) — chrome wrapper
    │   ├── AnimatePresence → AlertMessage (error / success)   (SE:144–147 / SEL:160–163)
    │   ├── title Input + save Button (endContent)             (SE:150–168 / SEL:166–183)
    │   ├── new-file Input + "delete active file" Button       (SE:172–206 / SEL:187–221)
    │   ├── "add new file" / "save new file" Button            (SE:208–215 / SEL:223–230)
    │   └── PresetDropdown  (SE:216–220 only — absent in SEL)
    └── <div grow pt-3 flex flex-col relative>  (SE:224 / SEL:234, SEL adds overflow-hidden)
        ├── SandpackLayout  (SE:225–229 / SEL:235–241)
        │   ├── SandpackFileExplorer   (SE:233–239 / SEL:244–249) — only when width > 768
        │   ├── ResizablePanel > SandpackCodeEditor  (SE:243–260 / SEL:254–271) — width > 768
        │   │   └── (mobile fallback: bare SandpackCodeEditor)  (SE:262–277 / SEL:273–288)
        │   ├── {/* <SandpackConsole /> */}  (SE:279 / SEL:290) — commented out
        │   └── SandpackPreview         (SE:280–287 / SEL:291–298)
        └── AnimatePresence → black loading veil while status is 'initial'  (SE:289–308 / SEL:300–319)
```

`SandpackConsole` is imported in both but only appears in a comment; there is no live console pane. The loading veil is an absolute `bg-black rounded-2xl` div rendered while `(!status || status === 'initial')` (SE:290 / SEL:301), covering only the editor/preview area (it sits inside the second wrapper div, not the chrome).

### 1.2 `SandpackProvider` props

| Prop | SandEditor | SandEditorLoaded |
|---|---|---|
| `style` | `{ display:'flex', flexDirection:'column', flexGrow:1, padding:16 }` (SE:330–335) | identical (SEL:339–344) |
| `files` | `presets[preset].files as SandpackFiles` (SE:339) | `cobble.files` (SEL:348, no cast) |
| `theme` | `nightOwl` (SE:340) | `nightOwl` (SEL:349) |
| `template` | `presets[preset].template` (SE:341) | `presets[cobble.preset].template` (SEL:350) |
| `options.externalResources` | `presets[preset].externalResources` (SE:343) | `presets[cobble.preset].externalResources` (SEL:352) |
| `customSetup` | commented out (SE:336–338) | commented out (SEL:345–347) |
| `autoSave` | commented out (SE:348) | commented out (SEL:357) |

Key point: in both, **`files` is the source of the sandbox contents** — the preset starter bundle for new cobbles, the saved MongoDB bundle for loaded ones — while `template` / `externalResources` always come from `presets[...]` (6a §1). `options.visibleFiles` / `options.activeFile` exist only as comments in both (SE:344–345 / SEL:353–354), so `cobble.activeFile` is **not** restored on load; `activeFile` is whatever Sandpack activates from the files.

### 1.3 Hooks & shared state

| Hook / state | Source | Usage (SE / SEL) |
|---|---|---|
| `useSandpack()` | `@codesandbox/sandpack-react` | SE:54 / SEL:69, inside `SandLayout` |
| `sandpack.{files, addFile, activeFile, deleteFile, lazyAnchorRef, openFile, status}` | — | destructured SE:55 / SEL:70; all used (files→save body, addFile/openFile→new-file flow, deleteFile→delete button, lazyAnchorRef→chrome wrapper, status→loading veil) |
| `sandpack.{runSandpack, updateFile, updateCurrentFile}` | — | destructured **SE:55 only**; all three unused in either file |
| `sandpack.visibleFiles` | — | destructured SE:55 / SEL:70; unused in both |
| `useDocumentClientSize()` | `hooks/useDocumentClientSize.ts` | `{ width }` SE:57 / SEL:72 — initial `document.documentElement.clientWidth` (0 in SSR), then `window.innerWidth` on resize |
| `useWindowSize()` | `hooks/useWindowSize.ts` | `{ height }` SE:58 / SEL:73 — initial `undefined` (SSR/hydration match), then `window.innerHeight` |
| `useUser()` | `@clerk/nextjs` | `{ user, isLoaded }` SE:69 / SEL:84 — save guard only |
| `useState` ×6 (SE:47–52 / SEL:61–66) | — | `title`, `newFileName`, `showNewFileInput`, `error`, `message`, `saved` |
| `useState` ×2 (SE:61,63 / SEL:76,67) | — | `initWidth`, `resizeValue` (see table below) |
| `useEffect` (SE:65–67 / SEL:78–80) | — | syncs `initWidth` to `resizeValue` on `[resizeValue, width]` changes |
| `useCallback` | — | `saveCobble` (SE:72 / SEL:88), `deleteActiveFile` (SE:110 / SEL:126); `saveNewFile`/`addNewFile` are plain functions in both (SE:114,132 / SEL:130,148) |

State seeding & flow (initial values differ — see §2):

| State | SE initial | SEL initial | Where it flows |
|---|---|---|---|
| `title` | `''` (SE:47) | `cobble.title` (SEL:61) | Input value → save body |
| `resizeValue` | `initWidth` (SE:63) | `cobble.resizeValue` (SEL:67) | `ResizablePanel` `setResizeValue` → save body |
| `initWidth` | `(width - 200 - 32) / 2` (SE:61) | `cobble.resizeValue` (SEL:76) | `ResizablePanel` `initWidth` |
| `preset` (outer) | `'react'` (SE:321) | `cobble.preset` (SEL:330) | provider `files`/`template`/`externalResources` + save body |
| `files`, `activeFile` | from live `sandpack` (SE:55) | from live `sandpack` (SEL:70) | save body |
| `saved`, `error`, `message` | `false` / `''` / `''` | same | save button disabled state, `AlertMessage` rendering |

Derived layout values (both): `minWidth = 200` (SE:59 / SEL:74), `maxWidth = width - 32 - (minWidth*2)` (SE:60 / SEL:75), and

```ts
// SE:138 (SEL:154 — breakpoint 420 instead of 540)
const sandpackComponentHeight = !!height ? width <= 540 ? (height - 238) / 2 : width <= 768 ? (height - 194) / 2 : (height - 148) : 0;
```

i.e. full height (`height - 148`) on desktop, halved on tablet/mobile.

### 1.4 UI chrome (NextUI + framer-motion)

| Element | SE | SEL | Notes |
|---|---|---|---|
| Title `Input` | 150–168 | 166–183 | `color="primary" radius="full" size="md" placeholder="new cobble"` |
| Save `Button` (Input `endContent`) | 158–166 | 174–181 | `variant="flat" size="sm" disabled={saved}`; label `<Loader/>` while saving else `'save cobble'`. SE has `className="px-4"`, SEL does not |
| New-file `Input` (in `motion.div`) | 179–189 | 194–204 | `placeholder="newFileName.txt"`, `disabled={!showNewFileInput}`; cross-fades with delete button via `AnimatePresence` + `toolVariants` (module-level, SE:22–44 / SEL:36–58) |
| "delete active file" `Button` | 197–205 | 212–219 | `color="danger" variant="ghost"`, calls `deleteActiveFile()` → `deleteFile(activeFile)` |
| "add new file" / "save new file" `Button` | 208–215 | 223–230 | toggles `showNewFileInput`; on save: `addFile({ ["/"+name]: { code: '' } }, undefined, true)` + `openFile` (SE:114–130 / SEL:130–146) |
| `PresetDropdown` | 216–220 | **absent** | `onSelect={onChangePreset} selected={preset}` |
| `SandpackLayout` | 225–229 | 235–241 | `style={{ borderRadius:'14px', borderWidth:0 }}`; SEL adds `width:'100%'` |
| `SandpackFileExplorer` | 233–239 | 244–249 | only `!!height && width > 768`; `style={{ height: sandpackComponentHeight, flexGrow: 0, width: minWidth }}` |
| `ResizablePanel` | 243–248 | 254–259 | `initWidth / minWidth / maxWidth / setResizeValue` |
| `SandpackCodeEditor` | 249–260 (desktop), 262–277 (mobile) | 260–271 / 273–288 | `showTabs, showInlineErrors, showLineNumbers, wrapContent` all `true`; `closableTabs` commented out; height = `sandpackComponentHeight` |
| `SandpackPreview` | 280–287 | 291–298 | `style={{ height: sandpackComponentHeight }}`, `showOpenInCodeSandbox={false}`; `showRefreshButton`/`showRestartButton` commented out |
| Loading veil | 289–308 | 300–319 | see 1.1 |
| `AlertMessage` | 145–146 | 161–162 | `<AlertMessage type="error" message={error}/>` and `<AlertMessage message={message}/>` in an `AnimatePresence` |
| `Loader` | 166 | 181 | 10px CSS-animated dot (`components/Loader.tsx`, styled-jsx) inside the save button |

`ResizablePanel` (`components/ResizablePanel.tsx`, 84 lines): framer-motion `useMotionValue` initialized to `initWidth` clamped into `[minWidth, maxWidth]` (line 25–27); a right-edge drag handle (`drag="x"`, `dragMomentum={false}`, lines 63–81) updates the motion value **and** calls `setResizeValue(newWidth)` on every drag step (lines 28–40), which is what persists the width into the cobble doc; double-click on the panel resets to `initWidth` (lines 59–61).

### 1.5 Save flow (client-side, end-to-end)

Identical in both except the endpoint and response handling:

1. Click "save cobble" → `saveCobble` (SE:72 / SEL:88).
2. **Guard** (SE:73 / SEL:89): `if (!!title && (!!isLoaded && !!user))` — else if `!title` → error `"A title is required"` (4 s, SE:99–102 / SEL:115–118); else → error `'Sorry, guests cannot save projects'` (4 s, SE:103–106 / SEL:119–122).
3. `setSaved(true)` → save button disables and shows `<Loader/>`.
4. `fetch` POST with `JSON.stringify({ title, preset, files, activeFile, resizeValue })`; headers `Accept: "application/json, text/plain, */*"` and nonstandard `"Description-Type": "application/json"` (server never reads it — see 05-api-routes.md):
   - SE: `"/api/addCobble"` (SE:76)
   - SEL: `"/api/editCobble?id=" + cobble._id` (SEL:92)
5. Response JSON is fetched then **discarded**: SE:90 `let savedCobble = await response.json();` (variable unused); SEL:106 `response = await response.json();` (reassigns the fetch `response` variable, also unused). **No `response.ok` check** — an HTTP 500 with a parseable JSON body is treated as success.
6. On success: `setError('')`, `setSaved(false)`, `setMessage('saved! :)')`, cleared after 3 s (SE:91–94 / SEL:107–110). **No navigation, no state update** — the user stays in the editor; the cobble only appears in `/cairn`'s `CobbleList` after visiting that page.
7. `catch (errorMessage: unknown)` → `setError(errorMessage as string)`, `setSaved(false)` (SE:95–98 / SEL:111–114). Catches fetch/JSON-parse failures; the API routes' `throw new Error(e).message` produces a 500 response, not a rejected promise (server behavior in 05-api-routes.md).

Dependency arrays: SE:108 `[activeFile, files, preset, title, isLoaded, resizeValue, user]`; SEL:124 adds `cobble._id`.

### 1.6 Theme

`nightOwl` from `@codesandbox/sandpack-themes` is imported at SE:4 / SEL:4 and passed **only** to `SandpackProvider theme={nightOwl}` (SE:340 / SEL:349). No theme prop is passed to `SandpackCodeEditor`/`SandpackPreview` (they inherit from the provider context). This contrasts with `SandPreview.tsx`, which uses `theme="dark"` (6a §3).

### 1.7 Shared verbatim excerpts

**Provider block** — `SandEditor.tsx:329–349` (SEL:338–357 differs only in the `files`/`template`/`options` sources, §2):

```tsx
<SandpackProvider
  style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, padding: 16 }}
  files={presets[preset].files as SandpackFiles}
  theme={nightOwl}
  template={presets[preset].template}
  options={{
    externalResources: presets[preset].externalResources,
  }}
>
  <SandLayout onChangePreset={onChangePreset} preset={preset} />
</SandpackProvider>
```

**Save fetch block** — `SandEditor.tsx:74–94` (SEL:89–110: endpoint `"/api/editCobble?id=" + cobble._id`, response line is `response = await response.json();`):

```tsx
        setSaved(true);
        let response = await fetch("/api/addCobble", {
          method: "POST",
          body: JSON.stringify({
            title,
            preset,
            files,
            activeFile,
            resizeValue,
          }),
          headers: {
            Accept: "application/json, text/plain, */*",
            "Description-Type": "application/json",
          },
        });
        let savedCobble = await response.json();
        setError('');
        setSaved(false);
        setMessage('saved! :)')
        setTimeout(() => setMessage(''), 3000);
```

**Editor pane props** — `SandEditor.tsx:249–260` (SEL:260–271 identical):

```tsx
<SandpackCodeEditor
  style={{ height: !!height ? sandpackComponentHeight : '10px', minHeight: 0 }}
  showTabs={true}
  showInlineErrors={true}
  showLineNumbers={true}
  wrapContent={true}
/>
```

**Loading veil** — `SandEditor.tsx:289–308` (SEL:300–319 identical):

```tsx
<AnimatePresence initial={false}>
  {(!status || status === 'initial') &&
    <motion.div
      className="h-full w-full absolute top-0 left-0 bg-black rounded-2xl"
      initial="init" animate="anim" exit="init"
      variants={{ init: { opacity: 0 }, anim: { opacity: 1 } }}
    />
  }
</AnimatePresence>
```

---

## 2. Differences: SandEditor (new cobble) vs SandEditorLoaded (saved cobble)

| Aspect | SandEditor | SandEditorLoaded |
|---|---|---|
| Props | none | `{ cobble: CobbleServer }` (SEL:16–18) |
| `preset` state init | `'react'` (SE:321) | `cobble.preset` (SEL:330) |
| `title` state init | `''` (SE:47) | `cobble.title` (SEL:61) |
| `resizeValue` / `initWidth` init | `(width - 200 - 32) / 2` (SE:61,63) | `cobble.resizeValue` (SEL:67,76) |
| Provider `files` | `presets[preset].files as SandpackFiles` (SE:339) | `cobble.files` (SEL:348) |
| Provider `template` / `externalResources` | from `presets[preset]` (SE:341,343) | from `presets[cobble.preset]` (SEL:350,352) — pinned to the stored preset, not the `preset` state |
| Save endpoint | `/api/addCobble` (SE:76) | `/api/editCobble?id=` + `cobble._id` (SEL:92) |
| Save response line | `let savedCobble = await response.json();` unused (SE:90) | `response = await response.json();` reassignment, unused (SEL:106) |
| `saveCobble` deps | SE:108 | SEL:124 — adds `cobble._id` |
| `PresetDropdown` in chrome | yes (SE:216–220) | **no** — preset UI is absent; preset locked to `cobble.preset` |
| Mobile height breakpoint | `width <= 540` (SE:138) | `width <= 420` (SEL:154) |
| Save button className | `px-4` (SE:159) | none (SEL:174) |
| Editor wrapper div | `grow pt-3 flex flex-col relative` (SE:224) | adds `overflow-hidden` (SEL:234) |
| `SandpackLayout` style | radius/border only (SE:225–229) | adds `width: '100%'` (SEL:239) |
| `sandpack` destructure | adds `runSandpack, updateFile, updateCurrentFile` (SE:55, all unused) | no (SEL:70) |
| Unused imports | `Suspense` (SE:2), `SandpackFile` (SE:3), `SandpackConsole` (SE:3, comment-only), `SandpackFiles` (SE:3, type-cast-only) | `Sandpack` (SEL:3), `SandpackConsole` (SEL:3, comment-only), `SandpackFiles` (SEL:3, no cast used) |

### `Cobble` / `CobbleServer` type exports — `SandEditorLoaded.tsx:26–35` (verbatim)

These are the app-wide data types, imported by `SandPreview`, `CobbleList`, `app/cairn/page.tsx`, and `app/editor/[id]/page.tsx`:

```ts
26  export type Cobble = {
27    title: string;
28    preset: Preset;
29    files: {};
30    activeFile?: string;
31    resizeValue: number;
32  }
33  export type CobbleServer = Cobble & {
34    _id: string;
35  }
```

Notes: `files` is typed as bare `{}` (not `SandpackFiles`); `preset` is `Preset` (`keyof typeof presets`, from `PresetDropdown.tsx:8`). The save body in both editors serializes exactly `{ title, preset, files, activeFile, resizeValue }`, matching `Cobble` minus `_id`.

Render-tree differences are limited to the table above — the SandpackLayout tree (file explorer / resizable editor / preview / veil) is structurally identical.

---

## 3. Where each is used

| Route | Page | Component |
|---|---|---|
| `/editor` | `app/editor/page.tsx` (9 lines) | `<SandEditor />` (line 6) — no props, no `Suspense` wrapper |
| `/editor/[id]` | `app/editor/[id]/page.tsx` (25 lines) | `<SandEditorLoaded cobble={cobble} />` (lines 20–22) |

The `[id]` page is an **async RSC** page: line 12 `const cobbleRaw: unknown = await getCobble(params.id)` (via `lib/getCobble.ts:8–14` — `db("cobble").collection("cobbles").findOne({ _id: new ObjectId(id) })`), line 14 `const cobble: CobbleServer = JSON.parse(JSON.stringify(cobbleRaw))` — a deep copy that strips `ObjectId`/MongoDB-specific values into a plain JSON-serializable object before passing to the client component. No error/empty handling for a missing `id` (a `null` doc would flow into `SandEditorLoaded` and throw at `cobble.title`).

---

## 4. Preset switching behavior

**SandEditor (new cobble):** `PresetDropdown` (SE:216–220) calls `onSelect` → `onChangePreset` (SE:323–325) → `setPreset` in the outer component. Because the provider reads `files={presets[preset].files}`, `template={presets[preset].template}`, and `externalResources` from the **current** `preset` state (SE:339, 341, 343), a preset change re-renders `SandpackProvider` with the new preset's starter bundle. `SandpackProvider` syncs a changed `files` prop into the sandbox store, so **the entire file tree is replaced by the new preset's starter files and all unsaved edits are lost — with no confirmation dialog.** `SandLayout` is not remounted (its `title`/`newFileName`/`showNewFileInput` state persists across the switch). The save body then sends the live `sandpack.files` (now the new preset bundle) together with the new `preset` — so saving after a switch persists the starter bundle (plus any post-switch edits) under the current title.

**SandEditorLoaded (saved cobble):** there is **no** `PresetDropdown` in the chrome (the SEL:223–230 button is the last control), so the user cannot switch presets at all. The `preset` state is seeded from `cobble.preset` (SEL:330) and the provider is pinned to `presets[cobble.preset].template` / `.externalResources` with `files={cobble.files}` (SEL:348–352) — even the (unused-in-UI) `preset` state would not affect the provider. The `onChangePreset`/`preset` props are still threaded into `SandLayout` (SEL:359–363), so the save body's `preset` field would reflect a change if one ever occurred, but no UI path exists to trigger it.

---

## Uncertainties / notes for later steps

- The claim that `SandpackProvider` replaces sandbox contents when its `files` prop changes is **library behavior** (`@codesandbox/sandpack-react` watches the `files` prop and syncs it into the store), not code visible in this repo — no repo-side `key`/remount trick is used; if 6b's preset-switch description needs a citation, it would be the sandpack-react package, not the app source.
- `lib/getCobble.ts:17` does `throw new Error(e as string)` where `e` is `unknown` (same `new Error(e).message`-family quirk as the API routes, 05-api-routes.md).
- `SandPreview.tsx`'s unguarded `presets[cobble.preset]` lookup (6a §4) is the same unguarded pattern as the provider lookups here; a cobble stored with a commented-out preset key (`next`, `next-ts`, `html-css`) would throw in all of these.
- `app/editor/[id]/page.tsx` has no not-found handling for a missing cobble (relevant to §18 gotchas).
- `useDocumentClientSize` initializes from `document.documentElement.clientWidth/clientHeight` but its resize handler sets `window.innerWidth/innerHeight` (hooks/useDocumentClientSize.ts:13–14 vs 22–25) — a minor source-of-truth inconsistency; both hooks are only ever used for one dimension each in these files (`width` from the former, `height` from the latter).
