Read when: before a commit in a repo another session may be using, creating a worktree, or any history-rewriting command.

# Git and parallel sessions

## 1. Signs another session is here

- Dirty files you did not touch.
- The branch changed under you.
- Files you removed or reverted reappear.

The branch can change while you work: re-check `git branch --show-current` right before commit and right before push.

## 2. Worktree procedure

1. `git worktree add ../<repo>-<topic> -b <branch>`: sibling folder, nothing to add to `.gitignore`, no commit needed.
2. Copy `.env*` and `.vercel/project.json` from the main checkout.
3. Install dependencies.
4. Run the baseline check (build, tests) and report failures before starting, so they are not blamed on your change.
5. When merged: `git worktree remove ../<repo>-<topic>`.

Traps:
- A build from a worktree without `.env` ships a blank page.
- `vercel --yes` in a worktree without `.vercel/project.json` creates a new Vercel project.
- Deploy scripts may read hard-coded paths from the main checkout, not your worktree. Read the script before trusting it.

## 3. Commits

- Stage explicit paths only.
- Message to a file in the scratch dir, then `git commit -F <file>`.
- Subject: what and why. Bug fix: the confirmed cause goes in the body.
- No AI trailer. Configured identity only: never `git -c user.email=...` (2026-08-20: Vercel blocked a deploy over a mismatched author).

## 4. Incidents behind the rules

| Date | What happened |
|---|---|
| 2026-09-16 | `git commit -m` with line breaks: a line starting with "Vercel" ran `vercel` (case-insensitive filesystem), and two commits merged under a foreign message |
| 2026-09-16 | `git push -u origin <branch>` published another session's unfinished branch: the checkout had switched underneath |
| 2026-08-14 | `git add -A` swept four files of another session into a commit |
| 2026-06-05 | seven uncommitted files lost to a stray restore |

## 5. Destructive commands and the safe alternative

| Instead of | Do |
|---|---|
| `git reset --hard` | new branch from the good commit |
| `git checkout .` / `git restore .` | restore the named files you changed |
| `git clean -f` | `git clean -n`, show the list, ask |
| `git branch -D` | ask |
| `git push --force` | `--force-with-lease`, and only on request |
| `git stash` with someone else's changes | leave them; work in a worktree |

## 6. Stale refs

- Local `main` can be stale when a worktree holds it. `git fetch`, then compare against `origin/main`; never assume.
- After a merge, a green check may belong to an older commit: `gh run list --commit <sha>`.

## 7. Shell traps

- `perl -pe` with `$\` inside a regex: `$\` is the output record separator, not an escaped dollar.
- Comparing `import.meta.url` with `file://${argv[1]}` breaks on paths with spaces: use `pathToFileURL(argv[1]).href`.
- iCloud-synced folders (Desktop, Documents) can restore committed or deleted files into the tree; keep repos outside them.

## 8. Guard hook

A narrowed PreToolUse guard hook for destructive git commands is a possible follow-up, not installed.
