import { payload } from './registry'

const files = {
  "/App.js": {
    code: payload["/App.js"],
  },
  "/index.js": {
    code: payload["/index.js"],
  },
  "/public/index.html": {
    code: payload["/public/index.html"],
  },
  "/styles.css": {
    code: payload["/styles.css"],
  },
}

const reactThree = {
  environment: "create-react-app",
  entry: "/index.js",
  dependencies: {
    "react": "^18.0.0",
    "react-dom": "^18.0.0",
    "react-postprocessing": "1.4.0",
    "react-scripts": "^5.0.0",
    "@react-three/drei": "latest",
    "@react-three/fiber": "latest",
    "three": "latest",
  },
  externalResources: ["https://cdn.tailwindcss.com"],
  files: files,
}

export default reactThree