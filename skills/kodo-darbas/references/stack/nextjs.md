Read the installed version in package.json first; API facts via Context7; this card holds only the traps.

## Rules
- Server Component by default; `'use client'` only at the leaf that needs hooks, state or handlers.
- Fetch on the server, not in client components; pass the result down as props.
- Validate every Server Action and route handler input with a schema (Zod); never `formData.get('x') as string`.
- A Server Action is a public endpoint: check auth and ownership inside it, not only in the page.
- Siblings fetch in parallel; a parent `await` before rendering children makes them sequential.
- `loading.tsx`, `error.tsx`, `not-found.tsx` per segment that can be slow or fail.
- `after()` for logging or analytics that must not block the response.
- Edge runtime only if every dependency supports it.
- Next 15+: `params`, `searchParams` (pages, layouts, `generateMetadata`) and `cookies()`, `headers()` are Promises: `await` them (or `use()` in a client component). Verified, Next 15 upgrade guide.
- Next 15+: `fetch` is not cached by default (opt in with `cache: 'force-cache'`) and `GET` route handlers are not cached (opt in with `export const dynamic = 'force-static'`). Verified, Next 15 upgrade guide.
- With Cache Components enabled (Next 16), caching is explicit through `'use cache'`; check which model the project uses before reasoning about staleness.
- `next/dynamic` with `ssr: false` only in a Client Component; in a Server Component the build fails. Write it as a literal. Verified, current docs.
- Next 16: `middleware.ts` is renamed `proxy.ts` (export `proxy`), runs on Node.js only, the edge runtime is not supported there. Older versions keep `middleware.ts`. Verified, Next 16 upgrade guide.
- A build without the production env vars can bake empty values into client code: build with the right `.env`.

## Deep files
- `../deep/react/async-parallel.md`, `server-parallel-fetching.md`: open when a page awaits several sources.
- `../deep/react/server-serialization.md`: open when passing data to client components.
- `../deep/react/server-after-nonblocking.md`: open before adding work after the response.
- `../deep/react/async-suspense-boundaries.md`: open when part of a page streams.
- `../deep/react/bundle-defer-third-party.md`, `bundle-dynamic-imports.md`: open when adding a heavy client-only library.
- `../deep/react/server-cache-react.md`, `server-cache-lru.md`: open when deduplicating per-request or cross-request fetches.
