import { payload } from './registry'

const files = {
  "/App.tsx": {
    code: payload["/App.tsx"],
  },
  "/index.tsx": {
    code: payload["/index.tsx"],
  },
  "/public/index.html": {
    code: payload["/public/index.html"],
  },
  "/styles.css": {
    code: payload["/styles.css"],
  },
  "/tsconfig.json": {
    code: payload["/tsconfig.json"],
  },
}

const styledComponentsTs = {
  environment: "create-react-app-typescript",
  entry: "/index.tsx",
  dependencies: {
    "react": "^18.0.0",
    "react-dom": "^18.0.0",
    "react-scripts": "^4.0.0",
    "styled-components": "latest",
  },
  devDependencies: {
    "@types/react": "^18.0.0",
    "@types/react-dom": "^18.0.0",
    "typescript": "^4.0.0",
  },
  externalResources: ["https://cdn.tailwindcss.com"],
  files: files,
}

export default styledComponentsTs