import { Preset } from '@presets'
import apptsx from './files/App.p.tsx'
import indextsx from './files/index.p.tsx'
import packagejson from './files/package.p.json'
import indexhtml from './files/public/index.p.html'
import stylescss from './files/styles.pcss'
import tsconfigjson from './files/tsconfig.p.json'



const files = {
  "/App.tsx": {
    code: apptsx
  },
  "/index.tsx": {
    code: indextsx
  },
  "/package.json": {
    code: packagejson
  },
  "/public/index.html": {
    code: indexhtml
  },
  "/styles.css": {
    code: stylescss
  },
  "/tsconfig.json": {
    code: tsconfigjson
  },
};


const reactTs: Preset = {
  template: "react-ts",
  dependencies: {},
  externalResources: ["https://cdn.tailwindcss.com"],
  files: files,
}

export default reactTs