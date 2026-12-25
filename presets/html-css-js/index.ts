import { payload } from './registry'

const files = {
  "/index.html": {
    code: payload["/index.html"],
  },
  "/index.js": {
    code: payload["/index.js"],
    active: true,
  },
  "/styles.css": {
    code: payload["/styles.css"],
  },
}

const htmlCssJs = {
  environment: "parcel",
  entry: "/index.js",
  dependencies: {},
  externalResources: ["https://code.jquery.com/jquery-3.7.1.min.js"],
  files: files,
}

export default htmlCssJs