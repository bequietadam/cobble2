import { SandpackPredefinedTemplate, SandboxEnvironment } from '@node_modules/@codesandbox/sandpack-react/dist';
import files from './presetFiles';
import react from '../presets/react/index'

type Presets = {
  [key: string]: {
    template?: SandpackPredefinedTemplate;
    environment: SandboxEnvironment;
    dependencies: Record<string, string>;
    devDependencies?: Record<string, string>;
    entry?: string;
    externalResources: string[];
    files: {} | null;
  }
}


const presets: Presets = {
  "react": {
    // template: "react",
    environment: "create-react-app",
    entry: "/index.js",
    dependencies: {
      "react": "^18.0.0",
      "react-dom": "^18.0.0",
      "react-scripts": "^5.0.0",
    },
    externalResources: ["https://cdn.tailwindcss.com"],
    files: files['react'],
  },
  "react-ts": {
    // template: "react-ts",
    environment: "create-react-app-typescript",
    entry: "/index.tsx",
    dependencies: {
      "react": "^18.0.0",
      "react-dom": "^18.0.0",
      "react-scripts": "^4.0.0",
    },
    devDependencies: {
      "@types/react": "^18.0.0",
      "@types/react-dom": "^18.0.0",
      "typescript": "^4.0.0",
    },
    externalResources: ["https://cdn.tailwindcss.com"],
    files: files['react-ts'],
  },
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
  //   files: files['next-ts'],
  // },
  "styled-components": {
    // template: "react",
    environment: "create-react-app",
    entry: "/index.js",
    dependencies: {
      "react": "^18.0.0",
      "react-dom": "^18.0.0",
      "react-scripts": "^5.0.0",
      "styled-components": "latest",
    },
    externalResources: ["https://cdn.tailwindcss.com"],
    files: files['styled-components'],
  },
  "styled-components-ts": {
    // template: "react-ts",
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
    files: files['styled-components-ts'],
  },
  "framer-motion": {
    // template: "react",
    environment: "create-react-app",
    entry: "/index.js",
    dependencies: {
      "react": "^18.0.0",
      "react-dom": "^18.0.0",
      "react-scripts": "^5.0.0",
      "framer-motion": "latest",
      "styled-components": "latest",
    },
    externalResources: ["https://cdn.tailwindcss.com"],
    files: files['framer-motion'],
  },
  "framer-motion-ts": {
    // template: "react-ts",
    environment: "create-react-app-typescript",
    entry: "/index.tsx",
    dependencies: {
      "react": "^18.0.0",
      "react-dom": "^18.0.0",
      "react-scripts": "^4.0.0",
      "framer-motion": "latest",
      "styled-components": "latest",
    },
    devDependencies: {
      "@types/react": "^18.0.0",
      "@types/react-dom": "^18.0.0",
      "typescript": "^4.0.0",
    },
    externalResources: ["https://cdn.tailwindcss.com"],
    files: files['framer-motion-ts'],
  },
  "@react-three": {
    // template: "react",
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
    files: files['@react-three'],
  },
  "@react-three-ts": {
    // template: "react-ts",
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
    files: files['@react-three-ts'],
  },

  "p5.js": {
    // template:"static",
    environment: "static",
    entry: "/index.html",
    dependencies: {},
    externalResources: [],
    files: files['p5.js'],
  },
  "typescript": {
    // template: "vanilla-ts",
    environment: "parcel",
    entry: "/index.ts",
    dependencies: {},
    devDependencies: {
      "typescript": "^4.0.0",
    },
    externalResources: [],
    files: files['typescript'],
  },
  // "html-css": {
  //   template: "static",
  //   dependencies: {},
  //   externalResources: [],
  //   files: files['html-css'],
  // },
  "html-css-js": {
    // template: "vanilla",
    environment: "parcel",
    entry: "/index.js",
    dependencies: {},
    externalResources: ["https://code.jquery.com/jquery-3.7.1.min.js"],
    files: files['html-css-js'],

  }
}


export default presets;
