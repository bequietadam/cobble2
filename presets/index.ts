import { SandpackPredefinedTemplate, SandboxEnvironment } from "@node_modules/@codesandbox/sandpack-react/dist";
import react from "./react";
import reactTs from "./react-ts";
// import next from "./next";
// import nextTs from "./next-ts";
import styledComponents from "./styled-components";
import styledComponentsTs from "./styled-components-ts";
import framerMotion from "./framer-motion";
import framerMotionTs from "./framer-motion-ts";
import reactThree from "./@react-three";
import reactThreeTs from "./@react-three-ts";
import p5Js from "./p5.js";
import typescript from "./typescript";
import htmlCssJs from "./html-css-js";


export type Preset = {
  template?: SandpackPredefinedTemplate;
  environment: SandboxEnvironment;
  dependencies: Record<string, string>;
  devDependencies?: Record<string, string>;
  entry?: string;
  externalResources: string[];
  files: {} | null;
}

export type Presets = {
  [key: string]: Preset
}

// The per-preset folders export un-annotated consts (Step 5b–17 rule), so their
// template/environment literals widen to `string` at the declaration site. The
// `as Preset` assertions keep this registry assignable to the locked entry shape
// without touching the folders; the widened values are still the verbatim
// constants/presets.ts entry values at runtime.
const presets: Presets = {
  "react": react as Preset,
  "react-ts": reactTs as Preset,
  // "next": {
  //   template: "nextjs",
  //   dependencies: {},
  //   externalResources: ["https://cdn.tailwindcss.com"],
  //   // files: files['next'],
  //   files: null,
  // },
  // "next-ts": {
  //   template: "nextjs",
  //   dependencies: {},
  //   externalResources: ["https://cdn.tailwindcss.com"],
  //   // files: files['next-ts'],
  //   files: null,
  // },
  "styled-components": styledComponents as Preset,
  "styled-components-ts": styledComponentsTs as Preset,
  "framer-motion": framerMotion as Preset,
  "framer-motion-ts": framerMotionTs as Preset,
  "@react-three": reactThree as Preset,
  "@react-three-ts": reactThreeTs as Preset,
  "p5.js": p5Js as Preset,
  "typescript": typescript as Preset,
  "html-css-js": htmlCssJs as Preset,
}

export default presets;