Read when: the task is size L (several modules, unclear requirements, irreversible steps, or more than about a day of work).

# Planning large tasks

## 1. Spec-lite (max 15 lines, before any code)

```
GOAL:         one or two sentences, the user's outcome
NON-GOALS:    what this deliberately does not do
ACCEPTANCE:   runnable commands or observable checks that prove it is done
TOUCHES:      files and modules
IRREVERSIBLE: migrations, deletes, sends, deploys, paid calls
OPEN:         decisions still needed from the user
```

## 2. Question round

- Facts are your job, decisions are the user's. Look up everything the repo, tools or docs can answer before asking.
- Then ask every decision whose prerequisites are settled, in **one** numbered round. Each question carries your recommended answer, worded so "yes" accepts it.
- Do not ask what depends on an unanswered question; it goes in the next round.
- User away: proceed on your recommendations for reversible decisions; stop only before irreversible ones.

## 3. Slices

- Cut the work into vertical slices that each run end to end (tracer bullets), not layers ("all tables, then all APIs, then all UI").
- Each slice has its own check.
- Build slice 1 before planning the details of slice 4. What slice 1 teaches changes the rest.

## 4. Prototype

When the question is "does this logic feel right" or "what should this look like":
- Build a throwaway that answers only that question: marked as prototype, one command to run, no persistence, no tests.
- Fold the decision into the real code, then delete the prototype.

## 5. Design it twice

For an interface many callers will depend on:
- Sketch two or three different shapes before choosing: smallest interface, shaped for the most common caller, most flexible.
- Inline, a few lines each, with the trade-off in one line.
- Parallel agents for the comparison only if the user asks for it.

## 6. Plan output

| Slice | Builds it (ladder rung) | Check | Runs parallel with |
|---|---|---|---|
| 1. ... | ... | ... | ... |

- Order slices so each one ships something checkable.
- Only slices with disjoint files run in parallel.
- Mark the irreversible steps; they wait for the user's yes.
- On long tasks, keep this plan and its decisions in a scratch file so they survive context compaction.
