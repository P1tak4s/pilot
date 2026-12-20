Read the installed version in package.json first; API facts via Context7; this card holds only the traps.

## Rules
- Default `staleTime` is 0: every mount and window focus refetches. Set a sensible default on the `QueryClient`.
- `gcTime` (v5 name for `cacheTime`) is how long unused data is kept, not how long it is fresh.
- v5: `isPending` = no data yet (`status === 'pending'`); `isLoading` = `isPending && isFetching`, the first fetch in flight. A disabled query (`enabled: false`) stays `isPending` forever, so show spinners on `isLoading`. Verified, v5 source.
- v5: `keepPreviousData` option is gone: `placeholderData: keepPreviousData`, then read `isPlaceholderData`. Verified, v5 migration guide.
- Key factories with `as const` (`todoKeys.detail(id)`), one per feature, so invalidation matches.
- Optimistic update order: `cancelQueries`, snapshot, `setQueryData` (guard an empty cache), roll back in `onError`, `invalidateQueries` in `onSettled`.
- Prefer invalidating the narrowest key over manual cache writes; never invalidate the world after one field changes.
- A mutation should return only what changed; a one-field update once caused 1 write plus 11 refetches.
- Components call custom hooks (`useTodo(id)`), not raw `useQuery` with inline keys.
- Never mirror query data into `useState`; derive from it, or use `select` to shape it.
- Server rendering: one `QueryClient` per request, `dehydrate` on the server, `HydrationBoundary` on the client.
- `queryFn` must throw on HTTP errors (`fetch` does not), or errors look like success.

## Deep files
- `../deep/react/rerender-derived-state.md`: open when tempted to copy query data into state.
- `../deep/react/client-swr-dedup.md`: open when the same request fires from several components.
