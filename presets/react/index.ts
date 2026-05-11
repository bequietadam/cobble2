import appjsx  from './files/App.p.jsx' 
import indexjsx from './files/index.p.jsx'
import packagejson from './files/package.p.json'
import indexhtml from './files/public/index.p.html'
import stylescss from './files/styles.pcss'
import { Preset } from '@presets/index.js'


const files = {
  "/App.jsx": {
    code: appjsx
  },
  "/index.js": {
    code: indexjsx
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
}


const react: Preset = {
  template: "react",
  dependencies: {},
  externalResources: ["https://cdn.tailwindcss.com"],
  files: files,
}

export default react;