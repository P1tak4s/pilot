---
name: code-map
description: Keeps a codebase findable so a change starts in the right file without a search. Use it to write or refresh a project's CODEMAP.md (topics, where each kind of change goes, entry points) and one-line header comments, and to tidy a project's file layout into folders by topic ("sutvarkyk failų išdėstymą", "reorganise the folders", "where is X in this project", "map this codebase"). Also when a project has no map and you are about to search it for the third time.
---

# Code map

Goal: the next change in this project costs one read of `CODEMAP.md` and one open of the right file, not a grep
across the tree. Three pieces do it, cheapest first:

1. **`CODEMAP.md`** at the repo root: topics, where each kind of change goes, entry points. It is not loaded every
   session; CLAUDE.md (or AGENTS.md) carries one line pointing at it, so it costs tokens only when needed.
2. **A header comment** as each code file's first line: what the file does, in one sentence, and what it does not
   when that is the likely confusion. `inventory.mjs` reads these, so a map can be rebuilt without opening files.
3. **Folders by topic.** Files that change together live together, named after the topic (`invoices/`, not
   `utils2/`), so a grep for the topic word finds the folder first time.

Pick the mode from the request: **Map** (write or refresh the map, nothing moves) or **Tidy** (move files into a
layout by topic, then map). "Where is X" with a map present: read the map, answer, done.

## Inventory first (both modes)

```bash
node <this skill>/scripts/inventory.mjs <repo>          # every code file: folder, lines, header
node <this skill>/scripts/inventory.mjs <repo> --check  # stale map paths, files with no header, files over 300 lines
```

It skips ignored files, tests, build output, migrations and generated code. Read its output instead of opening
files; open a file only when its header is missing or unclear. On a large repo hand the header writing to
`pilot:haiku-darbininkas` (exact pattern: one comment line, the file's job, nothing else changed).

## Map mode

1. Run the inventory. Find entry points (package.json scripts, main/server files, router, deploy scripts).
2. Group files into **topics**: product areas (invoices, auth, campaigns) plus shared kinds (UI kit, API client,
   helpers). A topic is what a person would name when asking for a change, not a technical layer.
3. Add missing header comments (one line, the file's language comment syntax, above everything but a shebang or
   `'use client'`). Do not touch code.
4. Write `CODEMAP.md` in the format below. Paths in backticks, relative to the repo root, so `--check` can verify
   them. Keep it under ~150 lines: list folders and the files that matter, not every file.
5. Add one line to CLAUDE.md (or AGENTS.md, whichever the project has; create neither just for this):
   `Where things are: CODEMAP.md. Read it before searching; update it when files are added, moved or deleted.`
6. Run `--check`; fix until it prints ok, or list what is left (big files are reported, not split, in this mode).

### CODEMAP.md format

```markdown
# Code map

Stack: <framework, language, database, where it deploys>. Run: `npm run dev`. Check: `npm run build`.

## Where to change what
| To change | Go to |
|---|---|
| Invoice PDF layout | `src/features/invoices/pdf.ts` |
| Who can see a client | `supabase/migrations/` (RLS policies), `src/features/clients/access.ts` |
| A button's look everywhere | `src/ui/Button.tsx` |

## Topics
### Invoices: `src/features/invoices/`
Create, list, send and print invoices. Money maths in `totals.ts` only.
- `InvoiceList.tsx` list screen · `InvoiceForm.tsx` create and edit · `pdf.ts` PDF render · `api.ts` Supabase calls

### Shared
- `src/ui/` buttons, inputs, modals (the only ones)
- `src/lib/` pure helpers: dates, money formatting

## Entry points
- `src/main.tsx` app start · `src/routes.tsx` every route · `scripts/deploy.sh` deploy

## Gotchas
- Paths the framework or a script depends on: <list>. Do not move them.
```

"Where to change what" is the part that saves the most: write the 10-20 changes this project actually gets
(look at `git log --oneline -50` for what changes often) with the exact file.

## Tidy mode

Moving files is a refactor: behaviour stays exactly as it was. Follow pilot's refactoring rules.

1. **Safe start.** `git status` clean and `git branch --show-current`; branch `tidy/layout` first. If another
   session works in this checkout, use `git worktree add` instead.
2. **Inventory and fixed points.** Run the inventory. List what must not move: framework routing folders
   (`app/`, `pages/`, `routes/`), `supabase/functions/<name>/index.ts`, Expo/Next/Astro conventions, entry files
   named in package.json, Dockerfile, CI workflows and deploy scripts, and any path that appears as a string
   (grep the old path in scripts, configs, `import()`, test globs, tsconfig `paths`).
3. **Plan at high effort, then wait.** This is the step where thinking pays: a missed fixed point breaks the build
   or a deploy. Propose the target tree by topic, inside the project's existing convention (never a second
   layout beside the first). Show it as a table `now → after, why`, grouped by step, plus the fixed points. Stop
   and wait for a yes; moving files is hard to review after the fact.
   Default shape when the project has none: `features/<topic>/` (that topic's screens, components, logic, data
   calls), `ui/` (shared components), `lib/` (pure helpers), `server/` or `api/` (backend). A topic folder holds
   its own files; something used by two topics moves to shared, not into one of them.
4. **One topic per step.** `git mv` (keeps history), update every import of the moved files, then run the
   project's check (typecheck, build, tests). Once the plan is approved the moves are mechanical: hand each step
   to `pilot:haiku-darbininkas` with `effort: "low"` (this skill asks for it) and the exact old → new paths, the
   imports to update and the check to run; you only read its diff and the check's result. Grep the old path afterwards: zero hits outside git history. Commit each green step on its own.
   No check covers it: stop and say what to click through.
5. **Split only what was asked.** Files over ~300 lines with two jobs: list them with the seam; split one only
   when the person asks, as its own step.
6. **Map it.** Run Map mode on the new layout, then `--check`.
7. **Report** in a few lines: what moved where, fixed points left alone, files flagged as big, bugs noticed and
   not fixed.

## Keeping it true

A map that lies is worse than none. In every later change, in the same commit: new file gets a header, an added,
moved or deleted file gets its CODEMAP.md line, a new kind of change gets a "Where to change what" row. Before a
commit that moved files, run `--check`.
