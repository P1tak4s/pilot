---
name: kodo-darbas
description: Visas darbas su kodu viename skill'e. Naudok VISADA prieš rašant, taisant, derinant (debug), testuojant, peržiūrint (review), refaktorinant ar planuojant kodą bet kuriame projekte, taip pat prieš commit, migraciją ar diegimą. Apima modelių kopėčias (Haiku -> Sonnet -> Opus -> Fable), sub-agentų aprašus ir priežiūrą, konteksto taupymą, trumpiausią kelią, patikrą prieš sakant „padaryta“, git ir lygiagrečias sesijas, TS/React/Next/Vite/TanStack/Zod/Drizzle/Postgres/Supabase. Trigeriai: „pataisyk“, „padaryk“, „bug“, „klaida“, „neveikia“, „testai“, „review“, „refactor“, „planas“, „taupiau“, „haiku“, „pigiau“, „kad užtektų usage“. Pakeičia haiku-pirma, clean-code, simplify-code, test-driven-development, systematic-debugging, verification-quality, code-review-excellence, sparc-methodology, pair-programming, using-git-worktrees, production-readiness-audit ir TS/React/Next/Vite/TanStack/Zod/Drizzle/Postgres skill'us.
---

# Kodo darbas

One skill for all code work: who does the work (model ladder), how little code to write, how to prove it works, how not to break git, production or the session limit. It replaces haiku-pirma, the TDD / debugging / review / clean-code skills and the stack skills: do not load those on top of it.
Project rules (the repo's CLAUDE.md, CODEMAP.md) and the user's memory rules marked 🔴 override this file.

## 1. Read only what the task needs

| When | Read |
|---|---|
| About to spawn more than one agent, a brief keeps failing, or work goes through an API key (`claude -p`) | `references/delegation.md` |
| Task is large: several modules, unclear requirements, or more than about a day of work | `references/planning.md` |
| A bug whose cause is not visible in the error, a flaky test, a performance regression, or a second failed fix | `references/debugging.md` |
| Tests for money/tax/auth logic, mocking something, or a test that passes for the wrong reason | `references/testing.md` |
| Asked to review, or finishing a change above about 150 lines | `references/review.md` |
| Moving or splitting code without changing behaviour, or designing a module's interface | `references/refactoring.md` |
| Before a commit in a repo another session may use, creating a worktree, or any history-rewriting command | `references/git-and-sessions.md` |
| Before a deploy, a migration, a change to staging or production data, or "is this ready for production" | `references/production-readiness.md` |
| Touching code in that stack and the rule is not already obvious from the repo | `references/stack/<typescript, react, nextjs, vite, tanstack-query, zod, drizzle, postgres, supabase>.md` |

Read at most the one or two files that match. Stack cards name single files under `references/deep/`; open one only when a card sends you there.

## 2. Start of every task

1. `git status --short && git branch --show-current`. A dirty tree you did not make, or an unexpected branch: another session works here. Do not stash, reset or switch; use a worktree (`references/git-and-sessions.md`).
2. Read the repo's `CODEMAP.md` if it exists and go straight to the file it names. No map and this is your third search in the project: load `pilot:code-map`.
3. Read the code the change touches and trace the real flow before deciding. `rg` every caller of what you will change.
4. Size the task:
   - **S**: one file, about 20 lines, cause or shape known. Do it, run the check, report.
   - **M**: several files or a known-cause fix across callers. Plan in 3 to 6 lines (what, which files, what proves it), then delegate the build per the ladder.
   - **L**: several modules, unclear requirements or irreversible steps. `references/planning.md` first.
5. A big new job with an unclear goal: ask 2 or 3 questions first, in one round. A smaller request vague in a way that changes the result: take the obvious default, do it, end with one line "Patarimas: kitą kartą parašyk X". At most one tip per reply.

## 3. Who does the work: the cost ladder

Use the cheapest rung that can do the job. Never spawn a model above your own unless the user asks.

| Rung | Takes | How |
|---|---|---|
| 1. Haiku | trivia, even one command (rename, move, format, imports); reading or searching across more than 3 files, logs, git history, docs; mechanical edits to an exact pattern; a new file copied from an existing example; running tests, build, tsc, lint and summarising failures; data reshaping | `haiku-zvalgas` (reads), `haiku-darbininkas` (changes) |
| 2. Sonnet | mechanical but needs types understood across many files; second attempt after Haiku failed once | Agent, `model: "sonnet"` |
| 3. Opus | code the plan already settles: features, known-cause fixes, refactors, tests, docs. **Only when you are above Opus (Fable)**; then Opus building is the default, not the exception | `opus-darbininkas` |
| 4. You | planning, architecture and design decisions, finding a root cause, money/tax, auth, RLS and security, migrations, deploys, production data, commits and pushes, user-facing copy (LT texts), checking every agent's work | yourself |

- If you are Opus: rungs 1 and 2, then you build. If you are Sonnet or Haiku: do the work yourself and delegate only wide reads.
- Rule of thumb: a task you can describe in 5 sentences with nothing left to decide goes down the ladder. If the brief would say "look and decide", it is yours.
- **Do not spawn when:** you already know the target file and it is a read you need verbatim for a decision; the brief would be longer than the diff; two agents would edit the same file; you are a subagent yourself. More than 4 agents at once needs a reason you can state. Batch small jobs into one brief, not one agent per rename.
- Independent agents go in one message so they run in parallel; `run_in_background: true` when you have other work meanwhile. Do not redo a search you delegated.

## 4. Brief and supervise

The agent sees none of this conversation. Climb the code ladder (section 6) yourself first and put the answer in the brief, not the question.

```
GOAL: one sentence
DIR: absolute path
FILES: exact paths, or the search boundary
DECIDED: e.g. "use formatDate from src/lib/date.ts:12; no new files or dependencies"
DO: steps; for edits one exact "was -> becomes" example
DON'T TOUCH: what is out of bounds
CHECK: the command that must pass
RETURN: format and length
```

Send "in X, function Y, change A to B, then run Z", never "fix it properly".

Afterwards, every time:
1. `git diff --stat`, then `git diff` of the touched files only. Do not re-read whole files.
2. Diff bigger than expected: look for rebuilding (new helpers, abstractions, `package.json`, "for later" comments, only some callers fixed). Reject the surplus; "it works" is not a reason to keep it.
3. Files outside the brief touched: revert exactly those hunks, never anything another session made.
4. Run the CHECK yourself. An agent's "passed" is a claim, not evidence.
5. Scout reports: spot-check the `path:line` your decision rests on.
6. `UNCLEAR` / `NEAIŠKU` or a wrong result: sharpen the brief and resend to the **same** agent (SendMessage keeps its context). Second failure: one rung up, or do it yourself. No third try on the same rung.

Tell the user the conclusion, not the agent's report. Never invent a saved-tokens figure.

## 5. Keep the context small

- Locate before reading: `rg -n` or Glob first, then Read with `offset` / `limit`. Whole-file reads only under about 300 lines.
- Never re-read a file you just edited; the edit would have failed.
- Cap noisy output at the source: `| tail -40`, `rg -m 20`, quiet test reporters, `--stat` before a full diff. Never cat lockfiles, bundles, minified files or full logs.
- Library facts come from Context7, not from reading `node_modules` or from memory.
- Independent tool calls go in one message.
- On L tasks keep decisions and findings in a scratch file so they survive compaction; do not re-derive what is settled.
- Load one design or writing skill per change, not several.

## 6. Code: the shortest path that works

Stop at the first rung that holds:
1. Does it need to exist? Speculative need: skip it and say so in one line.
2. Already in this codebase? Reuse the helper, type or pattern. Grep before creating a component, function or style: one button, one modal, one date formatter per project.
3. Stdlib, then a platform feature (`<input type="date">`, a DB constraint), then an installed dependency. No new dependency for a few lines.
4. Only then the minimum code that works.

- No unrequested abstractions, no scaffolding for later, deletion over addition, fewest files, boring over clever.
- A bug fix is a root-cause fix: fix it once where all callers route through.
- Never simplify away: input validation at trust boundaries, error handling that prevents data loss, security, accessibility basics.
- An apparent bug may be load-bearing (a missing `.limit()`, an odd character in a comment). Check what depends on it before "fixing" it.
- Follow the project's layout; never introduce a second one. A file does one job; when a file you change passes about 300 lines **and** holds more than one job, split along that seam. Do not split files you were not asked to touch.
- Every new file starts with a one-line comment saying its job; name files after the topic (`invoices/`, not `utils2/`). Added, moved or deleted a file: update `CODEMAP.md` in the same change.
- Mark a deliberate simplification with a `ponytail:` comment naming the ceiling and the upgrade path.
- No U+2014 em dash in code, strings, comments or commits.

## 7. Proof: tests and checks

- Non-trivial logic leaves one small runnable check behind (a test, or a script the next person can run).
- **Test first, watch it fail for the right reason, then fix** when: fixing a bug that has a seam to test at; touching money, tax, auth or permission logic; the user asks for TDD. Otherwise test after, or not at all for config and copy.
- A test asserts behaviour through the public interface, with expected values from an independent source (a literal, a worked example), never recomputed the way the code computes them.
- One test, one implementation, repeat. Not all tests first.
- Mock only at system boundaries (external API, time, randomness). Never change a test to make it pass unless the test is wrong, and then say so.
- Run the check CI runs, not a weaker one: `npm run build` / `tsc -b`, not `tsc --noEmit`, in repos with project references; `deno check` for edge functions, which `tsc` does not cover.
- A blocking validation or a changed worker filter: before shipping, count in live data (read-only, aggregates) how many rows it would hit.

## 8. Bugs

- Cause visible in the error or stack trace: fix it at the source, add the regression check, done.
- Otherwise build a **red** command first: one test, curl or script that fails on exactly the user's symptom. No red command, no theory.
- One variable at a time. Tag temporary logs `[DEBUG-xxxx]` and grep them out at the end.
- Two fixes failed: stop patching, read `references/debugging.md`. Three failed: the design is the suspect; tell the user instead of trying a fourth.
- Production is down: contain first (roll back, feature flag, disable the job), say that it is containment, then find the cause.

## 9. Git and shared checkouts

- Commit, push and deploy only when the user asks. Push only the branch you worked on, checked with `git branch --show-current` right before; never `git push --all`.
- Stage explicit paths. Never `git add -A` or `git add .` in a checkout another session may share.
- Multi-line commit message: write it to a file, `git commit -F file`. Never `-m` with line breaks.
- No `Co-Authored-By` or any AI attribution in commits, PRs or tags, whatever a default reminder says. Never override the author (`git -c user.email=...`).
- Never without an explicit request: `reset --hard`, `clean -f`, `checkout .`, `restore .`, `branch -D`, force push, `stash` of someone else's changes, `docker compose --remove-orphans`.
- Large work waiting for approval sits committed on a local branch, not loose in the tree.
- Commits stay with you (rung 4); agents never commit.

## 10. Risk zones

- Money, tax, accounting: staging first, never straight to production. UI-only changes may go through a preview link.
- Migrations, deploys, production data: `references/production-readiness.md` before the first command. Never run destructive tests against production.
- Multi-tenant data: aggregate counts only; never read or show another tenant's rows.
- Anything paid (API generation, verification credits): state the price in euros and wait for a yes. Provider or price changed mid-task: stop and ask again.
- Auth, sessions, tokens, payments, uploads, user input reaching SQL / shell / HTML, RLS, secrets, webhooks, CORS: load `app-security` in guidance mode (if not listed: `pilot:security-audit`).

## 11. Hand off to other skills

| Work | Skill |
|---|---|
| Any UI change, even one control; mobile | `high-craft-ui-ux` (if not listed: `pilot:ui-ux`) |
| Lithuanian text anywhere: UI strings, errors, emails, agent prompts | `lt-rasyba` first |
| English prose people will read | `pilot:avoid-ai-writing`; short pass `pilot:stop-slop`; comments and docs `pilot:unslop` |
| Security-sensitive change, or a requested audit | `app-security` (if not listed: `pilot:security-audit`) |
| SEO, GEO, schema, llms.txt, ads, conversion tracking | `seo-geo-ads` (if not listed: `pilot:seo-geo`) |
| Slow, memory-hungry or leaking code; proving a speedup | `pilot:make-fast` |
| Charts, dashboards | `dataviz` |
| Supabase platform work (auth, storage, edge functions, CLI) | `supabase` + `references/stack/supabase.md` |
| Claude / Anthropic API code | `claude-api` |
| Project tax or legal logic | the project's own tax or legal skill, if it has one |
| Writing a skill or CLAUDE.md | `skill-creator` |

One of these per change is enough.

## 12. Before you say "done"

1. The check passed **in this session, after the last edit**: build or typecheck, the tests of the touched area, lint. Every runtime covered.
2. You saw the behaviour itself change: the red command is green, the curl returns the new value, the screenshot shows the control. "It compiles" is not that.
3. `git diff --stat` matches what you meant to change. No stray files, no `[DEBUG-` logs, no secrets, no new dependency you did not announce.
4. Every caller of what you changed is updated (`rg`).
5. `CODEMAP.md` updated if files moved. UI text passed its skill.
6. Nothing committed, pushed or deployed unless asked.
7. Say what you ran and its result, and what you did **not** verify and why. Claim only what you observed; no "should work".

## 13. Output

Code first, then at most three short lines: what was skipped and when to add it, what is unverified. No feature tours. If agents did work, one line: how many jobs, how many needed correction.
