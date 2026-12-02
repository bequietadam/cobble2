# 16. Key excerpts

Verbatim code a reader needs to reconstruct the app's core behavior. Every block is exact source from branch `main` (re-read at write time); line ranges are `file:START–END`. Env var *names* only — no values.

## 16.1 The only auth gate — `middleware.ts` (L1–17)

```ts
import { authMiddleware } from "@clerk/nextjs";
 
// This example protects all routes including api/trpc routes
// Please edit this to allow other routes to be public as needed.
// See https://clerk.com/docs/references/nextjs/auth-middleware for more information about configuring your Middleware
export default authMiddleware({
  publicRoutes: [
    '/',
    '/cairn',
    '/editor',
    '/editor/:id',
  ]
});
 
export const config = {
  matcher: ["/((?!.+\\.[\\w]+$|_next).*)", "/", "/(api|trpc)(.*)"],
};
```

Why it matters: the sole auth layer app-wide — `publicRoutes` open `/`, `/cairn`, `/editor`, `/editor/:id`; the matcher protects every other route (incl. all `/api/*`) with a Clerk session, and no handler does its own auth.
Refs: 04-routing §4.3, 08-auth §8.2, 05-api-routes (auth), 13-config-env.

## 16.2 The persistence core — `lib/` (4 files, 92 lines)

`lib/mongodb.ts` (L1–33):

```ts
import { MongoClient } from 'mongodb'

if (!process.env.MONGODB_URI) {
  throw new Error('Invalid/Missing environment variable: "MONGODB_URI"')
}

const uri = process.env.MONGODB_URI
const options = {}

let client
let clientPromise: Promise<MongoClient>

if (process.env.NODE_ENV === 'development') {
  // In development mode, use a global variable so that the value
  // is preserved across module reloads caused by HMR (Hot Module Replacement).
  let globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>
  }

  if (!globalWithMongo._mongoClientPromise) {
    client = new MongoClient(uri, options)
    globalWithMongo._mongoClientPromise = client.connect()
  }
  clientPromise = globalWithMongo._mongoClientPromise
} else {
  // In production mode, it's best to not use a global variable.
  client = new MongoClient(uri, options)
  clientPromise = client.connect()
}

// Export a module-scoped MongoClient promise. By doing this in a
// separate module, the client can be shared across functions.
export default clientPromise
```

Why it matters: the single shared `MongoClient` singleton — throws at module load if `MONGODB_URI` (name only) is missing, HMR-cached in dev; every read/write path awaits this one promise.
Refs: 07-data §7.1, 13-config-env §13.6, 05-api-routes (MongoDB access).

`lib/getCobble.ts` (L1–19):

```ts
import clientPromise from "./mongodb";
import { ObjectId } from "mongodb";



export default async function getCobble(id: string) {
  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    const cobble = await db.collection("cobbles").findOne({
      _id: new ObjectId(id),
    });
    
    return (cobble)
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }
}
```

Why it matters: the live read-one path (db `"cobble"`, `findOne`); returns `null` for a missing id, which `app/editor/[id]/page.tsx` never handles.
Refs: 07-data §7.3, 06b §3.

`lib/getCobbles.ts` (L1–17):

```ts
"use sever"
import clientPromise from "./mongodb";



export default async function getCobbles() {
  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    const cobbles = await db.collection("cobbles").find({}).limit(20).toArray();

    return (cobbles);
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }
}
```

Why it matters: the live read-list path — `find({}).limit(20)` with **no sort** (cairn shows the oldest 20; the rest are unreachable); line 1 is the inert `"use sever"` typo (not `"use server"`).
Refs: 07-data §7.3, 09-cairn §9.1, 14-conventions.

`lib/deleteCobble.ts` (L1–23):

```ts
"use server"
import clientPromise from "./mongodb";
import { ObjectId } from "mongodb";
import { revalidatePath } from 'next/cache'

export default async function deleteCobble(id: string) {

  try {
    const client = await clientPromise;
    const db = client.db("cobble");

    const cobble = await db.collection("cobbles").deleteOne({
      _id: new ObjectId(id),
    });

    revalidatePath('/cairn')

    return cobble;
  } catch (e) {
    console.error(e);
    throw new Error(e as string);
  }
};
```

Why it matters: the app's only `"use server"` action — `deleteOne` by `_id` (no `auth()`, no ownership match) followed by `revalidatePath('/cairn')`, the only cache interaction in the codebase.
Refs: 07-data §7.3/§7.4, 09-cairn §9.4, 15-build.

## 16.3 The live legacy API — `pages/api/` (2 files, 53 lines)

`pages/api/addCobble.js` (L1–21, full):

```js
import clientPromise from "../../lib/mongodb";

export default async function addCobble(req, res) {
  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    const { title, preset, files, activeFile, resizeValue } = JSON.parse(req.body);

    const cobble = await db.collection("cobbles").insertOne({
      title,
      preset,
      files,
      activeFile,
      resizeValue,
    });
    res.json(cobble);
  } catch (e) {
    console.error(e);
    throw new Error(e).message;
  }
};
```

Why it matters: the only CREATE path — no `req.method` check, no auth, stores no user id (ownership gap); the catch throws a *string* (`new Error(e).message`).
Refs: 05-api-routes (addCobble), 07-data §7.4, 12c-constants-pages.

`pages/api/editCobble.js` (L1–32, full):

```js
import clientPromise from "../../lib/mongodb";
import { ObjectId } from "mongodb";

export default async function editCobble(req, res) {
  try {
    const client = await clientPromise;
    const db = client.db("cobble");
    const { id } = req.query;
    const { title, preset, files, activeFile, resizeValue } = JSON.parse(req.body);
    

    const cobble = await db.collection("cobbles").updateOne(
      {
        _id: new ObjectId(id),
      },
      {
        $set: {
          title: title,
          preset: preset,
          files: files,
          activeFile: activeFile,
          resizeValue: resizeValue,
        },
      }
    );

    res.json(cobble);
  } catch (e) {
    console.error(e);
    throw new Error(e).message;
  }
};
```

Why it matters: the only UPDATE path — matches `_id` from the URL query only (no session/ownership check), so any signed-in user can edit any cobble.
Refs: 05-api-routes (editCobble), 07-data §7.4, 12c-constants-pages.

## 16.4 The domain shape — `SandEditorLoaded.tsx` (L26–35)

```ts
export type Cobble = {
  title: string;
  preset: Preset;
  files: {};
  activeFile?: string;
  resizeValue: number;
}
export type CobbleServer = Cobble & {
  _id: string;
}
```

Why it matters: the app-wide cobble doc shape (5 fields + `_id`), exported from a *client* component and imported by `SandPreview`, `CobbleList`, and both editor RSC pages; `files` is typed bare `{}`, not `SandpackFiles`.
Refs: 06b §2, 07-data §7.2, 14-conventions (types-from-client smell).

## 16.5 The preset shape — `constants/`

`constants/presets.ts` (L16–21, the `"react"` entry):

```ts
  "react": {
    template: "react",
    dependencies: {},
    externalResources: ["https://cdn.tailwindcss.com"],
    files: files['react'],
  },
```

Why it matters: one full preset entry — `template` (Sandpack preset), empty `dependencies`, `externalResources` (Tailwind CDN), and `files` pulled from the `presetFiles` map; all 11 active entries follow this shape.
Refs: 06a-editor-presets-preview §1, 12c-constants-pages.

`constants/presetFiles.ts` (L1872–1886, the export map):

```ts
const presetFiles = {
  "react": filesReact,
  "react-ts": filesReactTs,
  "next": filesNext,
  "next-ts": filesNextTs,
  "styled-components": filesStyledComponents,
  "styled-components-ts": filesStyledComponentsTs,
  "framer-motion": filesFramerMotion,
  "framer-motion-ts": filesFramerMotionTs,
  "@react-three": filesReactThree,
  "@react-three-ts": filesReactThreeTs,
  "p5.js": filesP5,
  "typescript": filesTypescript,
  "html-css-js": filesHtmlCssJs,
}
```

Why it matters: the 13-key map of starter bundles (each a `path → { code }` record) — note `"next"`/`"next-ts"` bundles exist here even though those presets are commented out in `presets.ts`, and there is no `"html-css"` bundle.
Refs: 06a-editor-presets-preview §1, 12c-constants-pages.

## 16.6 The client write path — `SandEditor.tsx` (L75–94)

```tsx
        setSaved(true);
        let response = await fetch("/api/addCobble", {
          method: "POST",
          body: JSON.stringify({
            title,
            preset,
            files,
            activeFile,
            resizeValue,
          }),
          headers: {
            Accept: "application/json, text/plain, */*",
            "Description-Type": "application/json",
          },
        });
        let savedCobble = await response.json();
        setError('');
        setSaved(false);
        setMessage('saved! :)')
        setTimeout(() => setMessage(''), 3000);
```

Why it matters: the only create-fetch in the app (guard at L73 — title + loaded `user` — per 06b §1.5) — the response is parsed then discarded with **no `response.ok` check**, and the nonstandard `"Description-Type"` header is never read server-side.
Refs: 06b §1.5, 05-api-routes (caller), 14-conventions (the 2 fetches).

## 16.7 The provider shell — `app/layout.tsx` (L1–34, full)

```tsx
import './globals.css'
import { ClerkProvider } from '@clerk/nextjs';
import { dark } from '@clerk/themes';
import { Inter } from 'next/font/google';
import { Analytics } from "@vercel/analytics/react";
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'Cobbles',
  description: 'Code Editor / Portfolio, built with NextJS 13 (app directory)',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ClerkProvider appearance={{baseTheme: dark}}>
      <html lang="en" className='dark h-full'>
        <head>
        </head>
        <body className={inter.className + ' ' + 'h-full'}>
          <Providers>
            {children}
          </Providers>
          <Analytics />
        </body>
      </html>
    </ClerkProvider>
  )
}
```

Why it matters: the active root layout — `ClerkProvider` (dark base theme, no key props; SDK reads `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`/`CLERK_SECRET_KEY`), Inter font, hardcoded `dark` class, `NextUIProvider` via `Providers`, and `<Analytics />`; the near-duplicate `layoutWorkaround.tsx` is dead.
Refs: 08-auth §8.1, 11-styling (always-dark, Inter), 13-config-env §13.6.

## 16.8 The cairn card grid & delete — `CobbleList.tsx`

Grid classes (L59):

```tsx
          className=" p-4 mb-auto overflow-auto grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
```

Why it matters: the collection wall layout — 1→2→3→4 columns at `sm`/`md`/`lg`, `gap-6`, scrollable; note the leading space inside the class string.
Refs: 09-cairn §9.3, 10-nextui (NextUI-token classes that die with the plugin).

Delete call sites (L33–35, L111):

```tsx
  const onClickDeleteCobble = async (id: string) => {
    await deleteCobble(id)
  }
```

```tsx
                          onClick={() => onClickDeleteCobble(cobble._id)}
```

Why it matters: the whole delete path — a bare `await` of the server action with no confirm, no loading state, no `try/catch`; the button (L108–115) renders only when `isLoaded && user` (L92).
Refs: 09-cairn §9.4, 07-data §7.3 (delete flow).
