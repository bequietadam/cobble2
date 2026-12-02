# 9. Collection page (cairn)

The `/cairn` route is the "collection" wall — a gallery of stored cobbles. Two files implement it: `app/cairn/page.tsx` (27 lines, async RSC) and `components/CobbleList.tsx` (160 lines, `"use client"`). No other file references this route's data (nav link to `/cairn` is `components/Navigation.tsx:27`, 08-auth §8.3).

## 9.1 What it lists

- **All stored cobbles, capped at 20** — `lib/getCobbles.ts:10` is `db.collection("cobbles").find({}).limit(20).toArray()`: **no sort, no skip, no pagination, no user filter** (07-data.md §7.3 — "the cairn wall shows the **oldest** 20 cobbles; anything beyond 20 is silently unreachable").
- **Public global gallery**: `/cairn` is in the middleware `publicRoutes` (guests allowed, 08-auth §8.2), and the query has no ownership predicate (07-data.md §7.4). Every visitor — signed in or not — sees the same 20 docs.
- Docs are the 5-field cobble shape `{title, preset, files, activeFile?, resizeValue}` + `_id` (07-data.md §7.2).

## 9.2 How it fetches

Async server component → `getCobbles()` (plain TS module, imported directly — no HTTP hop; 07-data.md §7.5) → **JSON deep-copy** to string-ify the MongoDB `ObjectId` into a string `_id` → render `<CobbleList cobbles={...} />`, or a bare `<p>` empty state. No `searchParams`, no `metadata`, no `loading.tsx`, no error boundary in `app/cairn/` — a `getCobbles()` throw (e.g. Mongo down) surfaces as Next.js's default RSC error page.

**Full file — `app/cairn/page.tsx` (27 lines, verbatim):**

```tsx
import CobbleList from '@components/CobbleList';
import { CobbleServer } from '@components/SandEditorLoaded';
import getCobbles from '@lib/getCobbles';



export default async function Cairn() {
  const cobblesRaw: unknown[] = await getCobbles();

  const cobbles: CobbleServer[] = JSON.parse(JSON.stringify(cobblesRaw));

  if (!cobbles.length) {
    return (
      <p>no cobble thrown yet...</p>
    )
  }


  return (
    <>
      <CobbleList cobbles={cobbles} />
    </>
  );


}
```

Line notes: L8 async RSC; L9 `getCobbles()`; L11 deep-copy (same pattern as `app/editor/[id]/page.tsx:14`); L13–16 empty state, exact text `no cobble thrown yet...`; L20–24 the only render path, a fragment wrapping `<CobbleList>`.

## 9.3 CobbleList anatomy

`components/CobbleList.tsx` — `"use client"` (L1). Imports: NextUI `Button, Card, CardFooter, Chip` (L2 — **`CardFooter` is imported but never used**), `SandPreview` (L4), `CobbleServer` type from `SandEditorLoaded` (L5), `motion` from `framer-motion` (L6), `Link` from `next/link` (L7), `useUser` from `@clerk/nextjs` (L8), the `"use server"` action `deleteCobble` from `@lib/deleteCobble` (L9).

- **Props**: `type CobbleListProps = { cobbles?: CobbleServer[] }` (L11–13) — `cobbles` is optional; guarded by `!!cobbles &&` (L54), so an undefined prop renders an empty fragment.
- **Container** (L55–60): `motion.div` with `containerVariants` (L38–49 — fade `opacity 0→1`, `easeOut`, 0.6 s; applied L55–58). Grid classes, **exact** (L59):
  ```
  " p-4 mb-auto overflow-auto grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
  ```
  1 col → 2 at `sm` → 3 at `md` → 4 at `lg`; `gap-6`, `p-4`, scrollable (`overflow-auto`), `mb-auto`.
- **Per-card wrapper** (L64–71): `motion.div` with `custom={id}` and **`key={id + cobble.title}`** (L66 — index + title, not `_id`; unstable key if list order changes). The per-card `initial`/`animate`/`variants` props are **commented out** (L67–69), so the `cardVariants` object (L16–28: `y: -100 → 0`, staggered `delay: id / 10`) is **defined but never used** — cards have no entrance animation; only the container fades in.
- **NextUI `Card`** (L72–77): `className="w-full cursor-default"`, `isFooterBlurred={true}`, `radius="lg"`. No `CardBody`/`CardFooter` children — content is laid out manually.
- **Title overlay** (L79–89): `motion.div` (with `layout`) — **`absolute bottom-0 z-10`**, i.e. the title bar floats at the *bottom* of the card over the preview: `className="flex wrap flex-col justify-between items-start rounded-2xl py-2 px-4 m-1.5 w-full shadow-medium absolute bottom-0 z-10 bg-gradient-to-r from-primary-100 to-black backdrop-blur-sm"`, `style={{ width: 'calc(100% - 12px)' }}` (offsets the `m-1.5` = 6 px per side). A `whileHover` height-change block is commented out (L84–87).
- **Clerk gate** (L92): `{(!!isLoaded && !!user) ?` — signed-in vs guest card variants:

| Variant | Lines | Content |
|---|---|---|
| **Signed in** | L94–128 | `<div>` row (L95, `flex w-full justify-between items-start pb-3`): `h4` title (L96, `text-white/50 drop-shadow-sm mr-1`) + preset `Chip` (L97–106: `classNames.content = " text-tiny text-white/60"`, `radius="full"`, `size="sm"`, `variant="flat"`, text `{cobble.preset}`). Then a **delete `Button`** (L108–115: `color="danger"`, `variant="ghost"`, `size="sm"`, `radius="full"`, `className="px-4 w-full mt-auto"`, `onClick={() => onClickDeleteCobble(cobble._id)}`), then an **open `Link`** (L116–127: `className="w-full mt-3"`, `href={'/editor/' + cobble._id}`) wrapping a `Button` (L120–126: `color="primary"`, `variant="ghost"`, `size="sm"`, `radius="full"`, `className="px-4 w-full"`, text `open`). The title row is **plain, not a link**. |
| **Guest** | L130–142 | A single `Link` (`href={'/editor/' + cobble._id}`, `className='flex w-full justify-between items-start'`) wrapping the same `h4` title + preset `Chip` (identical Chip styling, L132–141). **No delete button, no separate open button** — the whole title/chip row is the link. |

  Gate semantics per 08-auth §8.5: hidden while Clerk loads (`isLoaded === false`) too — during load the guest variant renders.
- **`<SandPreview>`** (L147–150): one **live, read-only Sandpack preview per card** — `<SandPreview cobble={cobble} disabled={true} />`. `SandPreview` (49 lines; fully documented in 06a §4) mounts a full `SandpackProvider` (template + dependencies + externalResources from `presets[cobble.preset]`, files from `cobble.files`, `theme="dark"`) wrapping `SandpackLayout` → `SandpackPreview` (no refresh button, no "open in CodeSandbox"). The `disabled` prop is declared but never read inside `SandPreview` (06a §4). **Perf implication: up to 20 independent Sandpack providers/iframes on one page** — each boots its own bundling/preview runtime; this is the dominant cost of `/cairn`, and it is why the 20-doc cap in `getCobbles.ts` matters.
- **Card order inside `Card`**: overlay `motion.div` first (L79), `<SandPreview>` second (L147) — the preview fills the card, the gradient title bar overlays its bottom edge.

**Verbatim card structure — `CobbleList.tsx` L63–154 (the `map` body):**

```tsx
              <motion.div
                custom={id}
                key={id + cobble.title}
                // initial="init"
                // animate="anim"
                // variants={cardVariants}
                className="w-full"
              >
                <Card
                  className="w-full cursor-default"

                  isFooterBlurred={true}
                  radius="lg"
                >

                  <motion.div
                    className="flex wrap flex-col justify-between items-start rounded-2xl py-2 px-4 m-1.5 w-full shadow-medium absolute bottom-0 z-10 bg-gradient-to-r from-primary-100 to-black backdrop-blur-sm"
                    style={{
                      width: 'calc(100% - 12px)',
                    }}
                    // whileHover={{
                    //   height: '270px',
                    //   // transition: { type: 'tween', duration: 0.25, }
                    // }}
                    layout
                  >


                    {(!!isLoaded && !!user) ?

                      <>
                        <div className='flex w-full justify-between items-start pb-3'>
                          <h4 className="text-white/50 drop-shadow-sm mr-1">{cobble.title}</h4>
                          <Chip
                            classNames={{
                              content: " text-tiny text-white/60",
                            }}
                            radius="full"
                            size="sm"
                            variant="flat"
                          >
                            {cobble.preset}
                          </Chip>
                        </div>
                        <Button
                          className="px-4 w-full mt-auto"
                          color="danger"
                          onClick={() => onClickDeleteCobble(cobble._id)}
                          radius="full"
                          variant="ghost"
                          size="sm"
                        >delete</Button>
                        <Link
                          className="w-full mt-3"
                          href={'/editor/' + cobble._id}
                        >
                          <Button
                            className="px-4 w-full"
                            color="primary"
                            radius="full"
                            variant="ghost"
                            size="sm"
                          >open</Button>
                        </Link>
                      </> :

                      <Link href={'/editor/' + cobble._id} className='flex w-full justify-between items-start'>
                        <h4 className="text-white/50 drop-shadow-sm mr-1">{cobble.title}</h4>
                        <Chip
                          classNames={{
                            content: " text-tiny text-white/60",
                          }}
                          radius="full"
                          size="sm"
                          variant="flat"
                        >
                          {cobble.preset}
                        </Chip>
                      </Link>
                    }
                  </motion.div>


                  <SandPreview
                    cobble={cobble}
                    disabled={true}
                  />

                </Card>
              </motion.div>
```

## 9.4 Delete / edit flows

**Delete** (signed-in cards only):

```
CobbleList.tsx:111  onClick={() => onClickDeleteCobble(cobble._id)}
CobbleList.tsx:33-35  const onClickDeleteCobble = async (id: string) => { await deleteCobble(id) }
lib/deleteCobble.ts   "use server" action:
  :12-14  db.collection("cobbles").deleteOne({ _id: new ObjectId(id) })
  :16     revalidatePath('/cairn')
  :18     returns the {acknowledged, deletedCount} result (client ignores it)
```

- The action does **no `auth()`** — only the Clerk middleware blocks anonymous invocations; any signed-in user can delete any cobble (no ownership check; 07-data.md §7.4, 08-auth §8.5).
- **No client-side removal, no confirm dialog, no loading state, no `try/catch`** — a failed delete is an unhandled promise rejection in the client console (07-data.md §7.3, verbatim action in 07-data.md §7.3).
- Success path: `revalidatePath('/cairn')` drops the page's server cache → Next.js re-renders the RSC → `getCobbles()` runs again → the deleted card is simply absent from the new list. There is no optimistic UI.

**"Edit" = open link**: there is **no inline edit** on `/cairn`. The open `Link` (signed-in: L116–127; guest: the whole title row L130–142) navigates to `/editor/{_id}` → `app/editor/[id]/page.tsx` (RSC, `getCobble(params.id)` + deep-copy) → `<SandEditorLoaded cobble={...} />` (06b). Save-back goes through the legacy `POST /api/editCobble?id=` (05, 06b) — the cairn page itself never writes.

## 9.5 Notes for a code-less assistant

- **Adding sort/pagination**: touch three places — `lib/getCobbles.ts:10` (add `.sort()` / `skip`+`limit` with params; note docs have **no timestamps** to sort by — only `_id`/insertion order, 07-data.md §7.2), `app/cairn/page.tsx` (read `searchParams`, pass through), `components/CobbleList.tsx` (pagination UI). The 20-cap is hardcoded in the lib, not in the page.
- **Adding a per-user view**: docs store **no user id** (07-data.md §7.2/§7.4) — you'd first add `userId` at write time (`pages/api/addCobble.js`) and backfill, then filter in `lib/getCobbles.ts:10`, and resolve the session **server-side** with `auth()` from `@clerk/nextjs` in the RSC page (`app/cairn/page.tsx`) — no server-side Clerk helper is used anywhere today (08-auth §8.4). The client's `useUser` is not a trustworthy source.
- **Page cost is Sandpack**: N cards = N `SandpackProvider`s + N preview iframes (L147–150). Any change that increases cards per page (pagination) multiplies this. `SandPreview` quirks (unguarded `presets[cobble.preset]` lookup throws for commented-out preset keys `next`/`next-ts`/`html-css`, `theme="dark"` string not `nightOwl`, unused `disabled` prop) are in 06a §4 — a bad doc can take the whole cairn page down via the RSC error boundary.
- **Stale/unused code in CobbleList**: `cardVariants` (L16–28) unused; `CardFooter` import (L2) unused; commented-out `whileHover` (L84–87) and card-animation props (L67–69).
- **Keys**: per-card `key={id + cobble.title}` (L66) — index-based; reordering/inserting the list re-keys cards. Prefer `cobble._id` if touching the map.
- **Layout quirk**: the title/chip/delete/open bar is `absolute bottom-0 z-10` *over* the preview (L80), so interactive controls sit on top of the live preview; the signed-in title row is not a link, the guest one is.
- **Empty state** is a bare `<p>` with no styling (cairn page L13–16); there is no distinction between "zero cobbles" and "fetch failed".
- **Types**: `CobbleServer` is imported from the *client* component `components/SandEditorLoaded.tsx:26–35` (code smell already flagged in 07-data.md §7.4) — moving types to `lib/` would decouple the RSC page from a client module.
