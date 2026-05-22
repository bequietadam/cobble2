import { SandpackPredefinedTemplate } from "@node_modules/@codesandbox/sandpack-react/dist";
import react from "./react";
import reactTs from "./react-ts";


export type Preset = {
  template: SandpackPredefinedTemplate;
  dependencies: {};
  externalResources: string[];
  files: {} | null;
}

export type Presets = {
  [key: string]: Preset
}


const presets: Presets = {
  "react": react,
  "react-ts": reactTs
}

export default presets;