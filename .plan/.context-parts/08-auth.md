# 8. Auth (Clerk)

Clerk is the only auth system. Versions: `@clerk/nextjs ^4.29.6`, `@clerk/themes ^1.7.9` (`package.json:12–13`). No `@clerk/clerk-react` imports anywhere (transitive only). **9 files** touch Clerk, all via `@clerk/nextjs` (plus `@clerk/themes` in the two layouts). Full symbol inventory: `authMiddleware`, `ClerkProvider`, `SignIn`, `SignUp`, `UserButton`, `useUser`, and `dark` (theme) — nothing else from Clerk is imported project-wide (verified by grep).

## 8.1 Provider setup — `app/layout.tsx`

`app/layout.tsx` (34 lines) is the **active** root layout (Next.js only recognizes `layout.tsx`; the filename `layoutWorkaround.tsx` is not picked up — dead code, see below).

```tsx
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
```

- **Exact props**: `appearance={{baseTheme: dark}}` only — `dark` is imported from `@clerk/themes` (`app/layout.tsx:3`). **No** `publishableKey`, `afterSignInUrl`, `afterSignUpUrl`, `publishableKeyForTesting`, etc.
- **Where it sits**: outermost element of the tree — wraps `<html>`/`<body>`/`<Providers>` (lines 21–32). Everything else in the app (including `<Navigation />` via `app/template.tsx:16` and all pages) is inside it.
- **What it reads**: the SDK env vars `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (client) + `CLERK_SECRET_KEY` (server). Verified: **no** `process.env.NEXT_PUBLIC_CLERK*` / `process.env.CLERK*` reference exists anywhere in app source — the keys are consumed entirely inside the Clerk SDK.
- Rest of the layout: Inter font (`:8`), `metadata.title = 'Cobbles'` (`:10–13`), `<Analytics />` from `@vercel/analytics/react` (`:29`).

**Dead duplicate — `app/layoutWorkaround.tsx` (42 lines, never rendered):** near-identical root layout (`app/layoutWorkaround.tsx:22` `<ClerkProvider appearance={{ baseTheme: dark }}>` with the same `dark` import from `@clerk/themes`, line 7). Diffs: `title: 'COBBLE2'` (`:12`), a gradient bar div (`:28`), renders `<Navigation />` itself (`:30`) instead of via `template.tsx`, wraps children in the dead `ClientLayout` (`:32`), and has `<Providers>` commented out (`:29, :36`). Because Next.js only loads `layout.tsx` as the root layout, this file is inert — its `ClerkProvider` mount is never active. (Flagged in 01-overview and 04-routing; do not treat it as live code.)

## 8.2 Middleware config — `middleware.ts`

Root `middleware.ts` (17 lines) — full detail in 04-routing.md §4.3; here just the auth-relevant summary:

- `export default authMiddleware({ publicRoutes: ['/', '/cairn', '/editor', '/editor/:id'] })` (`middleware.ts:6–13`), matcher `["/((?!.+\\.[\\w]+$|_next).*)", "/", "/(api|trpc)(.*)"]` (`:16`, trpc entry vestigial).
- **Effect**: `/`, `/cairn`, `/editor`, `/editor/:id` are public (guests allowed); everything else matched is **protected** — i.e. all `/api/*` routes and, technically, `/sign-in/*` + `/sign-up/*` (harmless: the middleware's redirect target for unauthenticated visitors is the default sign-in URL `/sign-in` itself, so they land on the sign-in UI — no loop; see 04-routing §4.3).
- On protected routes the middleware redirects unauthenticated requests to sign-in; authenticated requests pass through with the session visible to `useUser()` (client) — and to `auth()`/`getAuth()` (server), **except nobody calls those server-side (8.4)**.

## 8.3 Components used

### `SignIn` — `app/sign-in/[[...sign-in]]/page.tsx` (full file, 8 lines)

```tsx
import { SignIn } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="flex justify-center items-center pb-16">
      <SignIn />
    </div>
  );
}
```

### `SignUp` — `app/sign-up/[[...sign-up]]/page.tsx` (full file, 8 lines)

```tsx
import { SignUp } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="flex justify-center items-center pb-16">
      <SignUp />
    </div>
  );
}
```

Both are bare server components wrapping the Clerk widget in a centered flex div — no props, no custom appearance (the `ClerkProvider` `baseTheme: dark` applies), no `afterSignInUrl`/`afterSignUpUrl`.

### `UserButton` — `components/Navigation.tsx`

```tsx
// components/Navigation.tsx:2 (import), :9 (hook), :31 (render)
import { UserButton, useUser } from '@clerk/nextjs';
...
const { user, isLoaded } = useUser();
...
<NavbarContent justify="end">
  {!!isLoaded && !!user && <UserButton afterSignOutUrl='/' />}
  <p className="hidden xs:block font-bold text-slate-300 pt-1">COBBLES</p>
</NavbarContent>
```

- **Exact props**: `afterSignOutUrl='/'` only (line 31). No `afterSignInUrl`/`afterSignUpUrl`/`signInUrl`/`signUpUrl` props.
- **Gate**: `!!isLoaded && !!user` — the avatar button is **hidden entirely for guests**; during the initial Clerk load (`isLoaded === false`) it is also hidden (no placeholder rendered).
- The rest of the navbar is three `TransitionLink`s — Home `/` (`:21`), Editor `/editor` (`:24`), Collection `/cairn` (`:27`). **There is no sign-in link or button in the navigation.**

### `useUser` in `components/CobbleList.tsx` (160 lines)

- `import { useUser } from '@clerk/nextjs';` (`:8`); `const { user, isLoaded } = useUser();` (`:31`).
- Gate at `:92`: `{(!!isLoaded && !!user) ?` — when signed in, each card renders title + preset `Chip` + **delete `Button`** (`:108–115`, `onClick={() => onClickDeleteCobble(cobble._id)}`, calls the `"use server"` action `lib/deleteCobble.ts` via `:33–35`) + "open" `Link` to `/editor/{_id}` (`:116–127`). When **not** signed in, the card renders only title + preset chip inside a link (`:130–142`) — **no delete control**.
- No confirmation, loading state, or try/catch around the delete (07-data.md §7.3).

### `useUser` in `components/SandEditor.tsx` (356 lines — save gating only; rest covered in 06b)

- `import { useUser } from '@clerk/nextjs';` (`:10`); `const { user, isLoaded } = useUser();` (`:69`).
- `saveCobble` guard at `:73`: `if (!!title && (!!isLoaded && !!user))` → POST `/api/addCobble` (`:76`); `else if (!title)` → error `"A title is required"` (`:100`); `else` → error **`'Sorry, guests cannot save projects'`** (`:104`), cleared after 4 s. The save button itself (`:158–166`) is always rendered (disabled only while `saved`, `:165`).

### `useUser` in `components/SandEditorLoaded.tsx` (367 lines — save gating only; rest covered in 06b)

- `import { useUser } from '@clerk/nextjs';` (`:10`); `const { user, isLoaded } = useUser();` (`:84`).
- `saveCobble` guard at `:89`: `if (!!title && (!!isLoaded && !!user))` → POST `/api/editCobble?id=` (`:92`); same two error branches: `"A title is required"` (`:116`), **`'Sorry, guests cannot save projects'`** (`:120`). Save button always rendered (`:174–181`, disabled while `saved`, `:180`).

### Not used (verified by grep — zero matches in any `.ts`/`.tsx`/`.js` source file)

- `SignedIn` / `SignedOut` — **no usage anywhere**.
- `SignInButton` / `SignUpButton` — **no usage anywhere** (relevant to §8.7).
- No other Clerk components (no `UserProfile`, `OrganizationSwitcher`, `ClerkLoaded`, etc.).

## 8.4 Server-side helpers used: **none**

Grep of all `@clerk/nextjs` imports project-wide yields exactly these symbols:

| File | Line | Symbols |
|---|---|---|
| `middleware.ts` | 1 | `authMiddleware` |
| `app/layout.tsx` | 2 | `ClerkProvider` |
| `app/layoutWorkaround.tsx` | 6 | `ClerkProvider` (dead file) |
| `app/sign-in/[[...sign-in]]/page.tsx` | 1 | `SignIn` |
| `app/sign-up/[[...sign-up]]/page.tsx` | 1 | `SignUp` |
| `components/Navigation.tsx` | 2 | `UserButton`, `useUser` |
| `components/CobbleList.tsx` | 8 | `useUser` |
| `components/SandEditor.tsx` | 10 | `useUser` |
| `components/SandEditorLoaded.tsx` | 10 | `useUser` |

(`@clerk/themes` adds only `dark`, in `app/layout.tsx:3` and `app/layoutWorkaround.tsx:7`.)

**`auth()`, `currentUser()`, `getAuth()` are imported and called nowhere** — no API route (`pages/api/*.js`), no server action (`lib/deleteCobble.ts`), no RSC page inspects the session server-side. Consequence: all three write paths (`addCobble`, `editCobble`, `deleteCobble`) know nothing about the user; the only server-side enforcement is the middleware's anonymous-request redirect, and there are no ownership checks of any kind (ownership gap documented in 05-api-routes.md and 07-data.md §7.4 — including the 7-point plan to add `userId` + server-side `auth()`; not repeated here).

## 8.5 Where login state gates behavior

| UI element | file:line | Gate condition | What changes for guests |
|---|---|---|---|
| `UserButton` (avatar menu) | `components/Navigation.tsx:31` | `!!isLoaded && !!user` | Hidden entirely (also hidden during Clerk load) |
| Delete button on cairn cards | `components/CobbleList.tsx:92` (button `:108–115`) | `!!isLoaded && !!user` | Card shows only title + preset chip + "open" link (`:130–142`); no delete control |
| Save button (new cobble, `/editor`) | `components/SandEditor.tsx:73` (button `:158–166`) | `!!title && (!!isLoaded && !!user)` | Button stays enabled; click with a title shows error `'Sorry, guests cannot save projects'` (`:104`) |
| Save button (loaded cobble, `/editor/[id]`) | `components/SandEditorLoaded.tsx:89` (button `:174–181`) | `!!title && (!!isLoaded && !!user)` | Same: error `'Sorry, guests cannot save projects'` (`:120`) |
| Pages `/`, `/cairn`, `/editor`, `/editor/[id]` | `middleware.ts:7–12` (`publicRoutes`) | public | Readable by guests (cairn list = global gallery, no per-user filter — 07-data.md §7.4) |
| All `/api/*` routes | `middleware.ts` matcher `:16` | protected (anonymous → redirect) | Unauthenticated `fetch` from a signed-out browser is blocked by the middleware; **but** any valid session passes with no per-user/ownership check (05, 07) |
| Server action `deleteCobble` | `lib/deleteCobble.ts` (via `CobbleList.tsx:9`) | middleware-only | Action performs no `auth()`; only the client hides the button |

Note the asymmetry: guests are blocked from *saving* by a client-side message (the server would accept the POST if the middleware let it through — which it doesn't, for anonymous requests) and from *deleting* by a hidden button; signed-in users face no ownership restrictions at all.

## 8.6 Env var names

Live (consumed by the Clerk SDK, never referenced in app source — verified by grep):

| Var | Consumed by |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `ClerkProvider` (client) / SDK |
| `CLERK_SECRET_KEY` | `authMiddleware` / SDK (server) |

Dead (in `.env.local`, consumed by nothing — documented in 13-config-env.md, not re-verified here): `NEXT_PUBLIC_CLERK_SIGN_IN_URI`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, `NEXI_PUBLIC_CLERK_AFTER_SIGN_IN_URL` (⚠️ typo: `NEXI` not `NEXT`), `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL`. Because none of the URI vars are read by the SDK in this codebase, post-sign-in/out navigation relies on Clerk defaults plus the one explicit prop `afterSignOutUrl='/'` (`Navigation.tsx:31`).

## 8.7 Sign-in / sign-up flow — **guests have no visible entry point**

- The sign-in page exists at `/sign-in/[[...sign-in]]` (8.3) and sign-up at `/sign-up/[[...sign-up]]`; both are rendered by Clerk widgets with no props.
- **How a guest reaches sign-in: only by typing the URL.** Verified by grep — **zero** occurrences of `sign-in`/`sign-up` in any source file's content: no `Link`/`href` to `/sign-in` or `/sign-up` anywhere, and no `SignInButton`/`SignUpButton` component used. `Navigation.tsx` is the only chrome, and its right side contains just `UserButton` (visible only **when already signed in**, `:31`) plus the static "COBBLES" label (`:32`).
- **UX finding**: a guest browsing `/` → `/editor` → `/cairn` sees no sign-in affordance at all. They can create and edit freely in the editor, then hit `'Sorry, guests cannot save projects'` on save — with no button, link, or message pointing them to `/sign-in`. Sign-up is equally unreachable. (Candidate for §18 gotchas / §17 recipe "add a guest sign-in entry point".)
- The one accidental "on-ramp": hitting any protected route (there are none in practice — every user-facing page is public) would redirect to the sign-in URL; as shipped, nothing in the app ever triggers that path for a guest.
