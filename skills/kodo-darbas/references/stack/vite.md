Read the installed version in package.json first; API facts via Context7; this card holds only the traps.

## Rules
- `vite build` does not type-check: run `tsc -b` (or the project's check) in CI and before deploy.
- `VITE_` variables are public: they ship in the bundle. No secrets with that prefix.
- `loadEnv(mode, cwd, '')` or `envPrefix: ''` exposes every variable to client code if it reaches `define`.
- A build without `.env` gives a blank page in production, not a build error: copy the env file before building.
- `vite preview` is not a production server.
- Stale chunks after a deploy: catch the dynamic-import error and reload once. Do not call `preventDefault()` on `vite:preloadError` without handling it: `React.lazy` then receives `undefined` and crashes.
- One chunk per package is an anti-pattern; group vendors deliberately or let the bundler split.
- Object-form `manualChunks` can move Vite's preload helper into a vendor chunk and load it on every page.
- Vite 8 (Rolldown): `build.rolldownOptions` replaces `build.rollupOptions` (still a deprecated alias); object-form `output.manualChunks` is removed, function form deprecated, use `output.codeSplitting` groups; `build.commonjsOptions` is a no-op. Verified, Vite migration guide.
- Vite 7 and earlier use Rollup: `build.rollupOptions.output.manualChunks` still applies there.
- Clear `node_modules/.vite` after dependency changes if the dev server serves old code.
- Aliases: `vite-tsconfig-paths` (or Vite's own tsconfig paths support if the installed version has it, check Context7) instead of duplicating `resolve.alias` and tsconfig `paths`.

## Deep files
- `../deep/react/bundle-dynamic-imports.md`, `bundle-conditional.md`, `bundle-preload.md`: open when splitting routes or heavy components.
- `../deep/react/bundle-barrel-imports.md`: open when the bundle has whole libraries for one import.
