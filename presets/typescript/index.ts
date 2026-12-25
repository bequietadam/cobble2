import { payload } from './registry'

const files = {
  "/index.html": {
    code: payload["/index.html"],
  },
  "/index.ts": {
    code: payload["/index.ts"],
    active: true,
  },
  "/styles.css": {
    code: payload["/styles.css"],
  },
  "/tsconfig.json": {
    code: payload["/tsconfig.json"],
  },
}

const typescript = {
  environment: "parcel",
  entry: "/index.ts",
  dependencies: {},
  devDependencies: {
    "typescript": "^4.0.0",
  },
  externalResources: [],
  files: files,
}

export default typescript