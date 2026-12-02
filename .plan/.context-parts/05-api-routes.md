# 5. API routes

All 5 API routes are **legacy Pages Router** handlers in `pages/api/*.js` (plain JS, ESM). There are **no App Router route handlers**: `app/api/` does not exist (verified — zero files under `app/api/`).

## Summary table

| Route | File (lines) | Methods handled | Request shape | Response shape | DB read/write | Own auth check | Client caller (file:line) | Status |
|---|---|---|---|---|---|---|---|---|
| `/api/addCobble` | `pages/api/addCobble.js` (21) | any — no `req.method` check (called with POST) | JSON body `{title, preset, files, activeFile, resizeValue}` | insertOne result `{acknowledged, insertedId}` | **write**: `cobble`.`cobbles` `.insertOne` | none | `components/SandEditor.tsx:76` | **USED** |
| `/api/editCobble?id=<id>` | `pages/api/editCobble.js` (32) | any — no check (called with POST) | query `id` + JSON body (same 5 fields) | updateOne result `{acknowledged, matchedCount, modifiedCount}` | **write**: `cobble`.`cobbles` `.updateOne` `$set` all 5 fields | none | `components/SandEditorLoaded.tsx:92` | **USED** |
| `/api/getCobble?id=<id>` | `pages/api/getCobble.js` (19) | any | query `id` | document or `null` | **read** — from db `"sondages"` ⚠️ **BROKEN** (line 7) | none | — | **DEAD (broken + unused)** |
| `/api/getCobbles` | `pages/api/getCobbles.js` (14) | any | — | array of docs, `.limit(20)` | **read**: `cobble`.`cobbles` `.find({}).limit(20)` | none | — | **DEAD** |
| `/api/deleteCobble?id=<id>` | `pages/api/deleteCobble.js` (19) | any | query `id` | deleteOne result `{acknowledged, deletedCount}` | **write**: `cobble`.`cobbles` `.deleteOne` | none | — | **DEAD** |

Common shape of all 5: `export default async function name(req, res)` inside a try/catch that ends `console.error(e); throw new Error(e).message;` — note this throws a **string** (`.message`), not an `Error`; Next.js turns it into a 500.

**HTTP methods:** no handler inspects `req.method`, so every route answers GET/POST/PUT/DELETE identically. The two live ones are invoked with POST.

**Auth:** none of the handlers performs any auth or ownership check. Protection is solely the Clerk `authMiddleware` in `middleware.ts` — its matcher (line 16) includes `"/(api|trpc)(.*)"`, so every `/api/*` request requires a Clerk session. No user id is stored on cobble documents, so **any signed-in user can add/edit/delete any cobble**.

**MongoDB access:** all 5 import the shared client from `lib/mongodb.ts` (33 lines): module-scoped `MongoClient` promise; throws at module load if `MONGODB_URI` is missing (lines 3–5); in dev the promise is cached on `globalThis._mongoClientPromise` to survive HMR (lines 13–24). Collection is `cobbles` in db `cobble` — except `getCobble.js:7` which uses `client.db("sondages")` (typo; no other file references that db).

## addCobble.js — LIVE

`pages/api/addCobble.js`, full file (21 lines):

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

Caller — `components/SandEditor.tsx:72-108` (`saveCobble` `useCallback`; fetch at line 76):

```tsx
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
    "Description-Type": "application/json", // nonstandard header name; the server never reads it
  },
});
let savedCobble = await response.json();
```

Client-side guards (SandEditor.tsx:73, 99-107): requires non-empty `title` and a loaded Clerk `user` (else "Sorry, guests cannot save projects"). The server validates nothing.

## editCobble.js — LIVE

`pages/api/editCobble.js`, full file (32 lines):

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

Caller — `components/SandEditorLoaded.tsx:88-124` (`saveCobble` `useCallback`; fetch at line 92):

```tsx
let response = await fetch("/api/editCobble?id=" + cobble._id, {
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
response = await response.json(); // note: reassigns the Response object to the parsed body
```

Same client-side guards as addCobble (title + logged-in user). No ownership check: `id` from the URL, not from the session.

## Dead routes

**getCobble.js (19 lines) — BROKEN + unused.** Reads `client.db("sondages")` at line 7 (every other route uses `"cobble"`), then `cobbles.findOne({_id: new ObjectId(req.query.id)})`, `res.json(cobble)`. No client code references `/api/getCobble` (only `PLAN.md` and `tsconfig.json` mention the file). The live read path is `lib/getCobble.ts` (19 lines, db `"cobble"`, `findOne`, returns the doc), called from RSC `app/editor/[id]/page.tsx:12`.

**getCobbles.js (14 lines) — unused.** `cobbles.find({}).limit(20).toArray()`, `res.json(cobbles)`. No client references to `/api/getCobbles`. Live read path: `lib/getCobbles.ts` (17 lines; same query; note inert `"use sever"` directive typo on line 1), called from RSC `app/cairn/page.tsx:9`.

**deleteCobble.js (19 lines) — unused.** `cobbles.deleteOne({_id: new ObjectId(req.query.id)})`, `res.json(cobble)`. No client references to `/api/deleteCobble`. Live delete path: `lib/deleteCobble.ts` (23 lines) — a `"use server"` action (line 1) that deletes then calls `revalidatePath('/cairn')` (line 16), invoked from `components/CobbleList.tsx:34` (import at line 9).

## The two-style inconsistency & migration notes

**Current split — three persistence paths, two router styles:**

| Operation | Path | Style |
|---|---|---|
| Write (add) | client `fetch` → `pages/api/addCobble.js` | Pages Router API route (JS), client-side |
| Write (edit) | client `fetch` → `pages/api/editCobble.js` | Pages Router API route (JS), client-side |
| Read (one) | RSC `app/editor/[id]/page.tsx:12` → `lib/getCobble.ts` | App Router + direct TS lib import |
| Read (list) | RSC `app/cairn/page.tsx:9` → `lib/getCobbles.ts` | App Router + direct TS lib import |
| Delete | `components/CobbleList.tsx:34` → `"use server"` action `lib/deleteCobble.ts` | App Router server action |

The app is App Router for all pages (`app/`), yet the two writes go through legacy `pages/api` fetched from client components. The 3 dead `pages/api` routes (getCobble/getCobbles/deleteCobble) are orphaned duplicates of the `lib/` helpers.

**What migrating the 5 `pages/api` routes to `app/api/*/route.ts` would involve:**

1. **File moves** — `pages/api/addCobble.js` → `app/api/addCobble/route.ts` (likewise for the other four); the `pages/` directory disappears.
2. **Handler signature** — `export default async function addCobble(req, res)` becomes `export async function POST(req: NextRequest)` (from `next/server`); `req.body` (a string) becomes `await req.json()`; `res.json(x)` becomes `return Response.json(x)` (or `NextResponse.json(x)`).
3. **Query params** — `req.query.id` becomes `req.nextUrl.searchParams.get("id")` for the current query-string style, or `ctx.params.id` in the `params` argument if the route is made dynamic (`app/api/editCobble/[id]/route.ts`); in Next 14 `params` is a plain object, not a Promise.
4. **Method handling** — `export async function POST` naturally restricts to POST; the current "answers any method" behavior is dropped (a behavior change, but an improvement — the only real callers POST).
5. **lib/ imports keep working** — `lib/*.ts` is already TypeScript with default exports; the JS routes import it via relative path (`import clientPromise from "../../lib/mongodb"`), so the TS routes would import the same modules (relative `../../../lib/mongodb` or the `@lib/mongodb` alias — `tsconfig.json` defines the `@*` alias). No interop problem: default-export ESM interop is identical. One housekeeping item: `tsconfig.json:26` explicitly lists all five `pages/api/*.js` files in `include` (with `pages/api/addCobble.js` **duplicated twice**); that list entry is dropped once the files move.
6. **Client call sites do NOT change** — `components/SandEditor.tsx:76` (`fetch("/api/addCobble", ...)`) and `components/SandEditorLoaded.tsx:92` (`fetch("/api/editCobble?id=" + cobble._id, ...)`) keep the exact same URLs; Pages Router and App Router both serve the same path for a route handler named `app/api/addCobble/route.ts`.
7. **Auth gap (unchanged by migration)** — route handlers would **still** need explicit `auth()` checks from `@clerk/nextjs` if ownership/session verification is wanted. The Clerk middleware currently protects `/api/*` via its matcher, but **the handlers themselves never verify the session, and never check ownership** (cobble docs carry no user id). Migrating to `app/api` keeps the middleware matcher covering `/api/*` only if the matcher is preserved; the handlers remain unverified either way.
