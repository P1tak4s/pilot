Read the installed version in package.json first; API facts via Context7; this card holds only the traps.

## Rules
- `satisfies` checks a literal against a type and keeps the narrow inferred type; `as` only with a written reason.
- Unions from data: `const ROLES = ['admin', 'user'] as const; type Role = typeof ROLES[number]`.
- Branded types for ids and money (`type Cents = number & { __brand: 'Cents' }`) so a user id never passes as an order id.
- tsconfig `paths` are compile-time only: the bundler or runtime needs the same alias (Vite: `vite-tsconfig-paths`).
- "Inferred type cannot be named": export the type, or use `import type`, instead of annotating with `any`.
- In project-reference repos type-check with the CI command (`tsc -b` or the build), not `tsc --noEmit`, which can miss referenced projects.
- `tsc -b` covers only the projects listed; separate runtimes (Deno edge functions, scripts) need their own check (`deno check`).
- Do not paste `exactOptionalPropertyTypes` or `noPropertyAccessFromIndexSignature` into an existing codebase: count the errors first and ask.
- Migrating JS: `allowJs` + `checkJs` file by file, not a big-bang rename.
- `any` from `JSON.parse`, `fetch().json()` and `catch (e)` is a boundary: parse it (Zod) or narrow `unknown`.
- Narrow with type guards or discriminated unions; a non-null `!` is a claim you must be able to defend.
- U+200B or other odd characters in comments or strings may be deliberate: ask before "cleaning" them.
- Fix the type error at its cause; `// @ts-expect-error` only with a reason, never `@ts-ignore`.

## Deep files
- `../deep/typescript/utility-types.ts`: open when you need a mapped, conditional or branded type pattern.
- `../deep/typescript/tsconfig-strict.json`: open when setting up a new project's tsconfig (not for retrofitting an existing one).
