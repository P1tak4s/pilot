Read when: moving or splitting code without changing behaviour, or designing a module's interface.

# Refactoring and module design

## 1. Procedure

1. Start from a clean git state (committed, or on a branch), so every step can be undone.
2. One file or module per step; never the whole system in one pass.
3. Behaviour and design stay exactly as they were: move and reorganise, do not fix or improve along the way. Bugs you find go in the report, not in this step.
4. Run the tests, build or typecheck after each step. Nothing automated covers it: stop and tell the user what to click through before going on.
5. Finish with a line or two: what moved where.

## 2. Structure for a new project

Keep four kinds apart:

| Kind | Holds |
|---|---|
| Screens / routes | composition only, no heavy logic |
| Shared UI components | reusable presentation |
| Data and business logic | fetching, storage, API, state; no UI |
| Pure helpers | no I/O, no state |

## 3. Vocabulary

| Term | Meaning |
|---|---|
| Module | anything with an interface and an implementation (function, file, package) |
| Interface | everything a caller must know to use it: signature, invariants, errors, ordering, performance |
| Seam | a place where behaviour can be swapped without editing the caller |
| Adapter | a concrete implementation plugged into a seam |
| Depth | how much behaviour hides behind how small an interface |
| Locality | how much of a change stays inside one module |

## 4. Tests for a design

- **Deletion test:** delete the module in your head. Complexity vanishes: it was a pass-through, remove it. Complexity reappears in N callers: it earns its place.
- **One adapter is a hypothetical seam, two are a real one.** No interface until something actually varies.
- **Testing past the interface** (reaching into internals to test) means the module has the wrong shape.

## 5. Testability

- Accept dependencies instead of constructing them inside.
- Return results instead of mutating inputs.
- Keep the surface small.

## 6. Dependency categories

| Category | Example | How to test |
|---|---|---|
| In-process | pure function, in-memory state | merge it in and test directly |
| Local stand-in | PGLite, in-memory filesystem | run the stand-in in tests |
| Remote but owned | your own API or worker | port plus in-memory adapter |
| Third party | Stripe, email provider | injected port plus mock |

## 7. Renames and moves

`git mv`, then `rg` the old path and name, then the check. This is a `haiku-darbininkas` job; batch several into one brief.

## 8. Naming

A name that needs a comment is the wrong name. If no honest name comes, the design is murky: fix the design, not the name.
