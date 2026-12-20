Read the installed version in package.json first; API facts via Context7; this card holds only the traps.

## Rules
- Start independent promises together, await late and only in the branch that needs the value.
- Pass a client component only the fields it reads; everything passed is serialised into the page.
- Import from the subpath, not the barrel (`lodash/debounce`, icon subpaths), unless the bundler optimises that package.
- Functional `setState(prev => ...)` so callbacks keep stable deps and never read a stale closure.
- Expensive initial state: `useState(() => compute())`, not `useState(compute())`.
- Derive during render; never copy props or query data into state and sync it with an effect.
- Effect deps on primitives (`user.id`), not whole objects recreated every render.
- `count > 0 ? <X /> : null`, not `count && <X />` (renders `0`).
- Where the React Compiler is on, manual `memo` / `useMemo` / `useCallback` is mostly unnecessary; do not add it by reflex.
- Radix / shadcn `Select` without `<SelectValue>` can open invisibly and lock the page: always render it.
- App roots that break under Chrome auto-translate (`insertBefore` errors): add `translate="no"` to the root.
- Changing a shared component: check every branch, including the legacy one other screens still hit.
- A key that changes on every render remounts the subtree and loses its state.

## Deep files (CRITICAL/HIGH first)
- Waterfalls: `../deep/react/async-parallel.md`, `async-defer-await.md`, `async-dependencies.md`, `async-api-routes.md`, `async-suspense-boundaries.md`: open when a page or route awaits several things.
- Bundle size: `../deep/react/bundle-barrel-imports.md`, `bundle-dynamic-imports.md`, `bundle-conditional.md`: open when the bundle or first load is too big.
- Server rendering: `../deep/react/server-parallel-fetching.md`, `server-serialization.md`, `server-cache-lru.md`: open when writing Server Components.
- Long lists: `../deep/react/rendering-content-visibility.md`.
- Re-renders: `../deep/react/rerender-derived-state.md`, `rerender-functional-setstate.md`, `rerender-dependencies.md`, `rerender-memo.md`, `rerender-transitions.md`, `rerender-lazy-state-init.md`, `rerender-defer-reads.md`: open when profiling shows wasted renders.
- Other: `../deep/react/bundle-defer-third-party.md` (analytics after hydration), `rendering-hydration-no-flicker.md`, `client-event-listeners.md`.
