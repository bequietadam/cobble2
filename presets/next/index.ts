// Dormant preset — migrated per PLAN-presets.md Step 16 (folder + files + registry).
// Kept commented out: the registry wiring (presets/index.ts) is Step 18's job.
// Mirrors the old commented-out "next" entry in constants/presets.ts (the
// template + files: null shape). Payloads from the live `filesNext` block of
// constants/presetFiles.ts live in ./files/** and are inlined into
// ./registry.ts by scripts/build-presets.mjs (5 entries, no per-file flags).
//
// const next = {
//   template: "nextjs",
//   dependencies: {},
//   externalResources: ["https://cdn.tailwindcss.com"],
//   files: null,
// };
//
// export default next