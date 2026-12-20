Read when: about to spawn more than one agent, a brief keeps failing, or work goes through an API key (`claude -p`).

# Delegation

## 1. Routing table

"Builder" column applies only when you are above Opus (Fable); otherwise that work is yours.

| Work | Goes to |
|---|---|
| Trivia: `git mv`, new folders, copies, import and path updates after a rename, find-replace, sorting, formatter runs (prettier, `eslint --fix`), dependency install, README or doc path fixes. Always, even if it is one command; batch several into one brief | `haiku-darbininkas` |
| Where is X, who calls Y, how does a flow run across more than 3 files | `haiku-zvalgas` |
| Reading logs, git history, docs, long outputs | `haiku-zvalgas` |
| Running tests, build, tsc, lint and summarising failures | `haiku-darbininkas` |
| Change to an exact pattern across several files | `haiku-darbininkas` |
| New file copied from an existing example (component, test, migration copy with new names) | `haiku-darbininkas` |
| Data reshaping (CSV, JSON), Playwright screenshot scripts | `haiku-darbininkas` |
| Mechanical but needs types understood across many files; second try after Haiku failed once | Agent, `model: "sonnet"` |
| Code the plan already settles: features, known-cause fixes, refactors, tests, docs | Fable session: `opus-darbininkas`. Otherwise: you |
| Architecture, decisions, finding an unclear root cause | you |
| Money, tax, auth, RLS, security | you |
| Migrations, deploys, production data, commit and push | you |
| User-facing copy, design decisions | you |
| One grep or one read whose result you need verbatim for the next decision | you |

## 2. Brief variants

**Scout** (reads, decides nothing):
```
QUESTION: Which code paths write invoices.status, and under which conditions?
DIR: /abs/repo
BOUNDARY: src/, supabase/functions/; skip node_modules, dist, tests
RETURN: max 25 lines, path:line per claim, CONFIDENCE high/medium/low per claim
```

**Worker** (the 8-field form):
```
GOAL: Rename formatMoney to formatAmount everywhere.
DIR: /abs/repo
FILES: src/**/*.ts(x)
DECIDED: plain rename, no wrapper, no alias export
DO: was `formatMoney(x)` -> becomes `formatAmount(x)`; same for the import line
DON'T TOUCH: supabase/, generated types
CHECK: npm run build
RETURN: files changed count, CHECK result, failing lines only
```

**Opus builder** (Fable sessions):
```
GOAL / DIR / FILES / DON'T TOUCH / CHECK as above
DECISIONS ALREADY MADE: data shape, which helper to reuse, where the new code lives, what is out of scope
RETURN: STATUS, FILES (+/-), CHECK result, DECISIONS (choices the brief did not fix), RISKS (what to look at in the diff)
```

## 3. Rules that are easy to miss

- Subagents cannot start subagents. Split the Haiku legwork out yourself before briefing Opus; inside its task, legwork stays with Opus.
- Independent parts (backend and UI, separate modules) go to separate Opus agents in one message, each with its own files. Two agents never share a file.
- Never hand an agent a decision that touches a 🔴 memory rule.
- Agents never commit, push, deploy, write to a database or call paid APIs. The agent definitions enforce it; the brief must not contradict it.
- Agent answers `UNCLEAR` or `NEAIŠKU`: both mean the same, treat as a brief defect, not a failure of the agent.

## 4. Fan-out sizing

- Start from the number of independent questions, not "dimensions x 2".
- Cap at 4 agents unless each has disjoint files and a named check.
- Unsure the brief works: send one agent first, fix the brief, then fan out.
- Incident: 18 agents, 83 minutes, about 2M tokens, zero findings. Size to the question.

## 5. Review by an agent

Give it the diff command and the spec, never your conclusion. An agent handed your hypothesis returns it confirmed.

## 6. API workers (`claude -p` on an API key)

- `claude -p` with `ANTHROPIC_API_KEY` still bills the subscription unless `--bare` (verified 2026-10-25).
- Use `claude --bare -p ... --add-dir .` (bare finds no CLAUDE.md by itself) and `CLAUDE_CODE_MAX_RETRIES=2`.
- A headless worker loads no skills by itself: name in the brief every skill it must load (e.g. `lt-rasyba` for Lithuanian text).
- Test the key with a trivial prompt first; an invalid key fails fast with "Invalid API key".

## 7. Session end

Tell the user: jobs done by agents, how many needed correction. If one kind of job keeps failing on Haiku, move its row in section 1 up a rung (edit this file).
