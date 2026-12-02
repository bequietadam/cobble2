# 17. Extension recipes

Practical "how to do X **in this codebase**" recipes. All paths relative to project root; every file/line ref verified against branch `main`.

## 17.1 Add a new Sandpack preset

1. `constants/presetFiles.ts` — add a top-level bundle `const filesMyPreset = { "/App.js": { code: `...` }, "/index.js": { code: `...` }, "/package.json": { code: `...` }, ... }` (a `path → { code }` record, the SandpackFiles shape — copy the 5-file set of `filesReact`, lines 1–74). Declare package versions inside the bundle's `/package.json` code string (no preset uses the `dependencies` map).
2. `constants/presetFiles.ts` — add the key to the `presetFiles` export map (lines 1872–1886): `"my-preset": filesMyPreset,`.
3. `constants/presets.ts` — add an entry matching the `react` entry (lines 16–21): `template` (a `SandpackPredefinedTemplate`, type imported at line 1), `dependencies: {}`, `externalResources: []` (or CDN URLs — the 8 react-family presets use `https://cdn.tailwindcss.com`), `files: files['my-preset']`.
4. Nothing else — `PresetDropdown.tsx:23` builds the `/editor` menu from `Object.keys(presets)`, so the new key appears in the dropdown automatically. `Preset` (the key union, `PresetDropdown.tsx:8`) updates implicitly.

Note: the `Presets` type (`presets.ts:4-11`) allows `files: {} | null` — `null` is only used by the commented-out `next` entry; a new preset should always supply `files`.

**Gotchas:** `SandPreview.tsx:20/24/26` does UNGUARDED `presets[cobble.preset]` lookups — any cobble stored under a preset key missing from the map throws on `/cairn` (the commented-out `next`/`next-ts`/`html-css` entries at `presets.ts` L28–40/L91–96 show the failure pattern; refs 6a). The `presetFiles` export map has 13 keys vs 11 active presets (`next`/`next-ts` bundles exist with no active preset; no `html-css` bundle at all) — keep both files in sync (refs 12c). Preset switching in `SandEditor.tsx` REPLACES the whole file tree with the starter bundle — unsaved work is lost, no confirm (refs 6b).

**Refs:** 6a, 12c, 16.5.

## 17.2 Add a new component

1. Create `components/<PascalCaseName>.tsx` — flat layout, no subdirectories (refs 14.1). One component per file, default export.
2. Add `"use client"` on line 1 **only if** it uses state/effects/listeners. 5 live components (`AlertMessage`, `FileTabs`, `FrozenRouter`, `Loader`, `PresetDropdown`) omit it safely because every importer is a client component (refs 14.2).
3. Inline `type MyComponentProps = {...}` in the file (zero `interface` declarations in the codebase; refs 14.2).
4. Style with plain `className` strings (Tailwind utilities); no `clsx`/`tailwind-merge` — zero imports in the codebase (refs 14.4). Always-dark: no `dark:` variants; custom breakpoints `xs`420/`sm`540/`md`768/`lg`1024, no `xl`/`2xl` (refs 13.5).

Minimal skeleton (modeled on `AlertMessage.tsx` — note: no `React` import needed, automatic JSX runtime):

```tsx
type MyComponentProps = {
  label: string;
}

export default function MyComponent({ label }: MyComponentProps) {
  return (
    <div className="p-4">{label}</div>
  )
}
```

**Gotchas:** quote style is inconsistent repo-wide (single in `SandEditor.tsx`, double in most other files) — match the file you're editing, not a convention (refs 14.2).

**Refs:** 14.1, 14.2, 14.4, 12a.

## 17.3 Add a new page/route

1. Create `app/<route>/page.tsx` — a server component by default (`export default function Page()`, `async` if fetching); no `"use client"` (refs 14.2). Dynamic route: `type PageProps = { params: { id: string } }` as in `app/editor/[id]/page.tsx:4-8`.
2. Data: call `lib/` helpers directly from the RSC page — `await getCobble(params.id)` / `await getCobbles()` — then cast the raw doc(s) with the JSON round-trip: `const cobble: CobbleServer = JSON.parse(JSON.stringify(cobbleRaw))` (`app/cairn/page.tsx:9-11`, `app/editor/[id]/page.tsx:12-14`; refs 14.3).
3. If the route should be **public** (no Clerk session required): add it to `publicRoutes` in `middleware.ts:7-12` (currently `'/'`, `'/cairn'`, `'/editor'`, `'/editor/:id'`); everything else is already session-gated by the matcher at line 16 (refs 04, 16.1).
4. Internal navigation links: use `components/TransitionLink.tsx` (wraps `next/link` + the 250ms `.page-transition` fade; the 3 links in `Navigation.tsx:21/24/27` are the only usage) (refs 12a, 11).

**Gotchas:** there is no not-found convention for missing docs — `app/editor/[id]/page.tsx` passes a `null` cobble straight to `SandEditorLoaded`, which throws (refs 6b, 7a); `app/not-found.tsx` only catches unmatched routes. Every page automatically gets `Navigation` via the root `app/template.tsx`.

**Refs:** 14.2, 14.3, 04, 12a.

## 17.4 Add a new data field to Cobble

The 5 touch points:

1. **Types** — `Cobble` / `CobbleServer` in `components/SandEditorLoaded.tsx:26-35` (the only type site; imported by `SandPreview`, `CobbleList`, `app/cairn/page.tsx:2`, `app/editor/[id]/page.tsx:1`).
2. **Write routes** — `pages/api/addCobble.js`: add the field to the `JSON.parse(req.body)` destructure (L7) and the `insertOne` object (L9-15); `pages/api/editCobble.js`: same in the `$set` (L8, L12-25). The `lib/` read helpers need **no** change — they return raw docs and the RSC pages' JSON round-trip carries new fields through automatically (refs 07).
3. **Editor state + save body** — both editors POST the same 5-field body: `SandEditor.tsx:76-84` and `SandEditorLoaded.tsx:92-100` — add the field to both `JSON.stringify({...})` bodies. If it's editor state, declare it like `resizeValue` (`SandEditor.tsx:63`, `SandEditorLoaded.tsx:67`, seeded from `cobble.<field>` in the Loaded variant) and add it to the `saveCobble` `useCallback` deps (`:108` / `:124`).
4. **`SandPreview.tsx`** — no change unless the field is displayed: it reads only `cobble.files` and `presets[cobble.preset]` (refs 6a).
5. **Ownership context** — if the field is user-scoped (e.g. `userId`), follow the 7-point ownership plan: server-side `auth()` in the write routes (a client-sent `user.id` is spoofable), match `{ _id, userId }` in edit/delete, read filters, one-time backfill (refs 7.4).

**Gotchas:** the canonical doc types live in a *client* component (code smell — moving them to `lib/` is the clean fix; refs 7.2, 14.2); `files` is typed bare `{}`, not `SandpackFiles` (refs 7.2); `editCobble.js` `$set` overwrites all fields unconditionally (refs 12c); docs carry no timestamps and no owner today (refs 7.2).

**Refs:** 7.2, 7.4, 05, 6a, 6b, 16.4, 16.6.

## 17.5 Add a new API route

**The codebase way (what exists today — legacy Pages Router):**

1. Create `pages/api/<verbNoun>.js` (camelCase, e.g. `myCobble.js`), plain JS: `export default async function myCobble(req, res)`.
2. `import clientPromise from "../../lib/mongodb"`; `const db = client.db("cobble")`; collection `"cobbles"` (all 5 existing routes share this).
3. **Add the file to the `include` list at `tsconfig.json:26`** — `allowJs` is on and each `pages/api/*.js` file is listed individually (`addCobble.js` appears twice); a new `.js` file is not type-checked/bundled into the program without an entry.
4. Follow the shared body shape: `try { ... } catch (e) { console.error(e); throw new Error(e).message; }` (refs 12c, 16.3).
5. Client side: `fetch("/api/myCobble", { method: "POST", body: JSON.stringify({...}) })` with no `response.ok` check, matching `SandEditor.tsx:76` / `SandEditorLoaded.tsx:92` (refs 05, 14.6).

**The RECOMMENDED way (per the 7-point migration plan, refs 05):**

1. Create `app/api/<name>/route.ts` with `export async function POST(req: NextRequest)`; `await req.json()` for the body; `return Response.json(x)`.
2. Query params via `req.nextUrl.searchParams.get("id")` (or `ctx.params` in a dynamic `app/api/<name>/[id]/route.ts`).
3. Client fetch URLs stay identical — both routers serve `/api/<name>` (refs 05, point 6).

**Gotchas:** the legacy pattern's quirks are what a new route inherits: **no `req.method` check** (answers GET/POST/PUT/DELETE identically), the catch **throws a string** (`new Error(e).message`), and **no auth of its own** — protection is solely the Clerk middleware matcher `"/(api|trpc)(.*)"`, and no handler checks the session or ownership (refs 05, 16.1). `lib/mongodb.ts` throws at module load if `MONGODB_URI` is missing (refs 13.6).

**Refs:** 05, 12c, 13.2, 16.3.

## 17.6 Add a new hook

1. Create `hooks/<camelCase>.ts` with a `use` prefix (refs 14.1).
2. Default-export the function (`export default function useMyThing()`); if you need a type, use a `type` alias in the file (zero `interface`s; refs 14.2).
3. **No `"use client"` needed** if every importer is a client component — 3 of the 4 existing hooks (`useKeyPress`, `useMouse`, `useWindowSize`) omit it; only `useDocumentClientSize.ts:1` has the directive (refs 12b). Add it only if the hook might be imported from a server component.
4. For viewport size, prefer `useDocumentClientSize` (`@hooks/useDocumentClientSize`, returns `{ width, height }`) over raw `window` — it is the codebase's local-size hook, powering the `width > 768` file-explorer gate in both editors (`SandEditor.tsx:232`, `SandEditorLoaded.tsx:243`) (refs 11, 12b).

Skeleton (modeled on `useWindowSize.ts` — SSR-safe `undefined` initial state + resize listener):

```ts
import { useEffect, useState } from 'react';

type MyState = {
  value: undefined | number,
}

export default function useMyThing() {
  const [state, setState] = useState<MyState>({ value: undefined });

  useEffect(() => {
    function handle() {
      setState({ value: window.innerWidth });
    }
    window.addEventListener("resize", handle);
    handle();
    return () => window.removeEventListener("resize", handle);
  }, []);
  return state;
}
```

**Gotchas:** hooks lacking `"use client"` load only because every importer is a client component — fragile if ever imported from an RSC (refs 12b, finding 3); `useDocumentClientSize` measures `documentElement` on init but `window` on resize, so values can diverge (refs 12b, finding 2).

**Refs:** 12b, 14.1, 14.2, 11.
