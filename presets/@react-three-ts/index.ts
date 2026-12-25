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

const reactThreeTs = {
  environment: "create-react-app-typescript",
  entry: "/index.tsx",
  dependencies: {
    "react": "^18.0.0",
    "react-dom": "^18.0.0",
    "react-postprocessing": "1.4.0",
    "react-scripts": "^4.0.0",
    "@react-three/drei": "latest",
    "@react-three/fiber": "latest",
    "three": "latest",
  },
  devDependencies: {
    "@types/react": "^18.0.0",
    "@types/react-dom": "^18.0.0",
    "typescript": "^4.0.0",
  },
  externalResources: ["https://cdn.tailwindcss.com"],
  files: files,
}

export default reactThreeTs