# Cobbles — Presets Migration Context (feat/update-presets)

Personal online code editor ("Cobbles"): Next.js 16 + Sandpack + Clerk; preset-based starter bundles feed an in-browser editor and live previews. Lives at `cobble2/` inside this workspace.

## What the migration is

Migrate the preset registry from one giant string-registry (`constants/presets.ts` + `constants/presetFiles.ts` — 13 keys, files as embedded template strings) to **one folder per preset** under `presets/<key>/`:

- `presets/<key>/files/**` — raw payload files (`*.p.*` suffix), human-maintained sources of truth
- `presets/<key>/index.ts` — one `Preset` object per preset (template / dependencies / externalResources / files)
- `presets/index.ts` — root registry re-exporting the whole registry

Active presets: `react`, `react-ts` (already migrated — reference pattern), `styled-components`, `styled-components-ts`, `framer-motion`, `framer-motion-ts`, `@react-three`, `@react-three-ts`, `p5.js`, `typescript`, `html-css-js`. Dormant (migrated, kept commented out): `next`, `next-ts`. `html-css` is NOT migrated (broken — no payload exists in `presetFiles.ts`).

Name rule: **folder name = preset key exactly** (`p5.js` → `presets/p5.js/`). No aliasing.

## Key architectural decisions

- **Raw-loader**: `.p.*` payloads raw-loaded as strings by Turbopack via `raw-loader` (configured in `next.config.ts` turbopack `rules` — `*.p.*` and `*.pcss`). Do NOT rename `.pcss` → `.p.css` (`.css` is claimed by Next's built-in CSS pipeline and TypeScript; `.pcss` is an unknown suffix no tool claims — keep it). `.p.json`/`.p.html`/`.p.jsx`/`.p.tsx` are content-mirror names in the reference pattern.
- **Payload semantics**: payloads are *content* (virtual Sandpack files, e.g. `/package.json` → `files/package.p.json`). Do NOT normalize, fix, or "improve" content during migration — copy verbatim (incl. the malformed `/index.html` script tag in `typescript`, the `.p.js` sketch flag, etc.).
- **TS program rule**: payload files must NOT be pulled into the TypeScript program. This is **not** fixable by `tsconfig` `exclude`, and wildcard `declare module` ambient declarations do NOT win (measured — they never shadow relative imports under `moduleResolution: "bundler"` + `allowImportingTsExtensions`).
- **TS-ignore mechanism (chosen)**: PRIMARY — build-time generated manifest (see PLAN-presets.md Step 4–5): `scripts/build-presets.mjs` reads `presets/<key>/files/**`, generates `presets/<key>/registry.ts` with payload content inlined as JSON-string literals keyed by virtual path, and each preset's `index.ts` imports its registry and merges flags; `registry.ts` is committed (plain `next dev` works) with a `prebuild`/`predev` hook. FALLBACK (recorded, NOT chosen): import-map-style alias `@payloads/*` → tsconfig `paths` → `types/payload-stub.d.ts` — TS-side verified but runtime-unverified. Ambient module declarations: rejected (measured — never shadow relative imports). `.pcss` naming retained; do not rename `.pcss` → `.p.css`.
- **Registry**: `presets/index.ts` is the single entry for the whole registry; components import from `@presets` (tsconfig path alias `@*` → `./*`).
- **Import flip**: components (`SandEditor.tsx`, `SandEditorLoaded.tsx`, `SandPreview.tsx`, `PresetDropdown.tsx`) flip `@constants/presets` → `@presets`. Old `constants/presets.ts` + `constants/presetFiles.ts` stay untouched (reference only). Do NOT delete them.
- **Branch**: `feat/update-presets` from `feat/update-embed` (`5a4d4fb`). Fork the embed branch — embed work (`app/embed/**`, `pages/api/**`) untouched.

## Naming & API conventions

- Per-preset `index.ts` exports a single default `Preset` (shape identical to the current `constants/presets.ts` entries).
- `files` record keys are the virtual paths (`"/App.jsx"`, `"/package.json"`, `"/public/index.html"`, `"/styles.css"`, `"/tsconfig.json"`, `"/sketch.js"`…).
- `p5.js`'s `/sketch.js` payload must keep the Sandpack `active: true` flag on that file entry.
- Components currently consume `presets[key]` where `key` is a runtime string; `Preset` (key-union type) lives in `PresetDropdown.tsx` (`keyof Presets`) — do NOT confuse it with `Preset` (the object shape) in `presets/index.ts`.
- Paths/aliases: `@*` → `./*`; components import the registry from `@presets`; there are NO payload imports in TS (payloads stay raw files; `index.ts` imports generated `registry.ts`).

## Gotchas & do-nots

- Do NOT touch `app/embed/**`, `pages/api/**`, `constants/presetFiles.ts`, `constants/presets.ts` (keep as reference; the unused-react import in `constants/presets.ts` is pre-existing — leave it), `Globals.d.ts` (except for the wildcard-declaration change needed by the chosen TS-ignore mechanism), `next.config.ts` (except the raw-loader / turbopack rule if new payload types need it), `.plan/PLAN.md`, `.plan/CONTEXT.md` (UI-migration files — never overwrite).
- Keep `.pcss` naming. Keep payloads raw (string-loaded, `*.p.*`).
- New payload types NOT previously used (e.g. plain-JS `sketch.js`, plain-TS `index.ts`, `next-env.d.ts`) get the same raw `.p.*` treatment; the suffix must remain tool-unclaimed or the payload must be kept out of the TS program (see TS-ignore mechanism).
- `.next/` is stale build output (contains `NEWNEWNEW`) — never touch it.
- Empty scaffolding dirs (`presets/@react-three`, `presets/framer-motion`, `presets/html-css-js`, `presets/p5`, `presets/styled-components`) are leftover cruft — delete; re-key via the name rule (e.g. `p5` → `p5.js`).
- The `@react-three` key contains a literal `@` — allowed in a folder name on macOS/Linux; treat as-is, don't change the key.
- `next`/`next-ts` are migrated but kept commented out in the registry; `html-css` stays excluded (broken — no payload).
- `react/`/`react-ts/` reference folders: keep as-is except the optional cleanup step (NEWNEWNEW content) and the import-specifier flip required by the TS-ignore mechanism.
