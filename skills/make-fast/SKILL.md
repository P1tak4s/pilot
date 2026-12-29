---
name: make-fast
description: Makes slow code measurably faster or lighter, and proves it. Profiles the slow command, tries the change in a private copy, checks the output is identical, times old and new interleaved against a control, and applies the patch only after a yes. Use when something is slow, heavy or leaking (a script, build, test run, import, report, API endpoint, SQL query, page) or when a claimed speedup needs checking. Triggers - "slow", "make it faster", "optimise", "speed up", "too much memory", "memory leak", "benchmark", "did this get slower". Lithuanian - "lėta", "lėtai veikia", "pagreitink", "optimizuok", "stringa", "ryja atmintį", "kodėl taip ilgai", "ar tikrai greičiau".
---

# Make it fast

A speedup counts when the slow thing was measured, the output stayed the same, and the gain is larger than the
machine's noise. Everything else is a guess. `scripts/trial.mjs` checks all three; you find the cause and write the edit.

Script: `node <this skill>/scripts/trial.mjs` (written `trial` below). It needs Node 20+ and a git repository. Run it
without arguments for all options.

## 1. Pin down what is slow

Get one command that finishes, does the slow thing on realistic data, and prints a result (or a checksum of it) that
is the same every run. "The app is slow" is not measurable yet: find which screen, request, query or script.

- A command exists (`npm run build`, an import script): use it.
- It does not: write a small benchmark that calls the real function on data of real size. Keep it in the scratchpad and
  pass it with `--add`; it lands in `.pilot/<name>`, so its imports start with `../`.
- An endpoint, SQL query, web page, bundle size or leak: read `references/hotspots.md` for how to measure it.

**The copy isolates files, not the outside world.** The command runs many times (about 40 in a full check) and still
reaches databases, APIs, mail and paid services. Never point it at production or at anything that sends, charges or
writes shared data. Use a local or test database, or recorded input. If that is not possible, say so and stop here.

## 2. Find the cause before editing

```bash
trial profile -- node scripts/report.mjs     # self time by function
```

Node only; for the rest see `references/hotspots.md`. Then read the hot function **and its callers**: the cost is often
that it is called 10,000 times, not that it is slow. Mostly waiting instead of CPU means I/O: queries in a loop,
requests one after another. State the cause in one sentence with its number ("`unique` takes 71% because `includes`
rescans the list"). A part that takes 5% of the time cannot give more than 5%; leave it.

## 3. Try it in a private copy

```bash
trial start -- node scripts/report.mjs       # prints the trial id, the baseline and the folder to edit
```

The copy holds tracked and new files as they are now, plus `node_modules`. Ignored files such as `.env` stay out; add
only what the command needs with `--with`. Edit **only** in the printed folder. One idea per trial.

Look for the cheapest fix that removes the cause, in this order: do not do the work at all, do it once, do it in one
batch, use a better data structure or algorithm, run independent waits together, and only then cache, micro-tune or
move to another language. A cache needs an answer to "when is it wrong?" and "how large does it grow?".

Keep the behaviour: order, duplicates, empty and odd input, errors, mutation, rounding. Never tune to the benchmark's
own data. Running waits together: check rate limits and what happens when one fails.

## 4. Verify

```bash
trial verify <id> --check "npm test" --same "node scripts/report.mjs --empty"
```

- `--check`: the project's tests or typecheck. Must pass before and after.
- `--same`: other inputs whose output must not change. Give at least one the edit was not written for: empty,
  duplicates, large, invalid. The benchmark alone proves only its own input.
- `--goal memory` when memory is the problem.

| Verdict | Do |
|---|---|
| `VERIFIED` | go to step 5 |
| `REJECTED` | the behaviour changed, or it got slower or heavier. Fix the edit in the same copy, or drop the idea |
| `INCONCLUSIVE` | the gain is within noise, or the command is not repeatable. Quiet the machine or use a larger input, once |

Do not lower `--gain`, raise `--max-memory` or rerun until it passes. Three ideas failed: report what was measured and
stop; "already near what this design allows" is a valid result.

## 5. Show it, then apply after a yes

Show the diff (`trial diff <id>`), before and after with the interval, memory, what was compared and what was not.
Ask. A request to "make it faster" is a yes to trying; it is a yes to applying when the person also said to just do it.

```bash
trial apply <id>     # changes the project's files, does not commit. Refuses if they changed meanwhile
trial undo <id>
trial clean <id>     # deletes the copies; undo is gone after this
```

After applying, run the project's own check once in the real folder. Clean up when the person is done with it.

Report like this: "Report: 4.38 s to 1.86 s, 2.36x (95% 2.21 to 2.48), memory unchanged. Same output on 3 inputs, tests
pass. Measured on this Mac, not on the server." Never give a speedup you did not measure, and never turn one
function's gain into the whole program's.

## Limits

- Peak memory is the largest single process, not the sum of all of them. Not measured on Windows, where the script is
  untested.
- Money, tax, auth and permission code: the faster version gets the same review as any change there.
- Security checks, validation, durability (`fsync`, transactions) and error handling are not waste to remove.
