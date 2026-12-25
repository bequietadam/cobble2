// Dormant preset — migrated per PLAN-presets.md Step 17 (folder + files + registry).
// Kept commented out: the registry wiring (presets/index.ts) is Step 18's job.
// Mirrors the old commented-out "next-ts" entry in constants/presets.ts (the
// template + files: null shape; the entry's `files: files['next-ts']` import
// line is omitted — Step 19b deletes that import). Payloads from the live
// `filesNextTs` block of constants/presetFiles.ts live in ./files/** and are
// inlined into ./registry.ts by scripts/build-presets.mjs (10 entries, no
// per-file flags).
//
// const nextTs = {
//   template: "nextjs",
//   dependencies: {},
//   externalResources: ["https://cdn.tailwindcss.com"],
//   files: null,
// };
//
// export default nextTs