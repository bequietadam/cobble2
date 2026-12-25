import { payload } from './registry'

const files = {
  "/index.html": {
    code: payload["/index.html"],
  },
  "/sketch.js": {
    code: payload["/sketch.js"],
    active: true,
  },
  "/styles.css": {
    code: payload["/styles.css"],
  },
}

const p5Js = {
  environment: "static",
  entry: "/index.html",
  dependencies: {},
  externalResources: [],
  files: files,
}

export default p5Js