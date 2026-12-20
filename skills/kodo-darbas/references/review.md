Read when: asked to review, or finishing a change above about 150 lines.

# Review

Reviewing an agent's output is the supervision step in SKILL.md, not this file.

## 1. Scope

1. Files the user named; else `git diff` plus `git diff --cached`; else `git diff <base>...HEAD` (three dots: compares against the merge-base).
2. Confirm the diff is non-empty before anything else.
3. Read the repo's CLAUDE.md, AGENTS.md, CONTRIBUTING first. A local pattern is not a finding.

## 2. Two axes, separate headings, never merged

**Spec** (quote the request line for each finding):
- required but missing or partial
- present but not asked for (scope creep)
- implemented but wrong

**Standards:**
- breaches of documented repo rules (cite file and rule): can be hard violations
- then the smell baseline below: always judgement calls ("possible Feature Envy"). A documented repo rule overrides the baseline.

End with one line: findings per axis and the worst one within each axis. Do not rank across axes.

## 3. Smell baseline (what -> fix)

- Mysterious Name: name does not reveal what it does -> rename; no honest name means the design is murky.
- Duplicated Code: same logic shape in more than one hunk -> extract it, call from both.
- Feature Envy: reaches into another object's data more than its own -> move it onto that data.
- Data Clumps: same fields travel together -> one type, pass that.
- Primitive Obsession: a string or number stands for a domain concept -> give it a small type.
- Repeated Switches: same `switch` on the same type in several places -> one shared map or polymorphism.
- Shotgun Surgery: one logical change scatters edits across many files -> gather what changes together.
- Divergent Change: one module edited for unrelated reasons -> split by reason to change.
- Speculative Generality: hooks or params for needs the spec lacks -> delete, inline back.
- Message Chains: `a.b().c().d()` the caller should not know -> one method on the first object.
- Middle Man: mostly delegates onward -> cut it, call the target.
- Refused Bequest: subclass ignores most of what it inherits -> composition instead.

## 4. Efficiency and correctness checks

- Redundant or derived state stored instead of computed.
- Sequential awaits that could run concurrently.
- New work on a hot path (render loop, per-row query, per-request setup).
- Existence pre-check where attempting and handling the error is enough (and avoids a race).
- Leaks: listeners, subscriptions, intervals without cleanup.
- Stringly-typed values where a type or enum exists.

## 5. Labels and finding format

| Label | Meaning |
|---|---|
| `[blocking]` | must fix before merge |
| `[important]` | should fix |
| `[nit]` | optional |

Each finding: `path:line`, why it matters, the concrete fix.
- Skip what the formatter, linter or type checker already enforces.
- Code is clean: say so. Do not manufacture findings.

## 6. Size rule

- Under about 400 changed lines: one inline pass, both axes.
- Above: two agents in one message (Spec, Standards). Each gets the diff command, the spec or standards sources, and the smell baseline pasted in full; under 400 words back. Never more than two.

## 7. Simplify pass (user asks to "clean up")

- Apply only high-confidence, behaviour-preserving fixes.
- Keep to the reviewed files; no churn elsewhere.
- Run the smallest check that covers them.
- Do not stage or commit.
