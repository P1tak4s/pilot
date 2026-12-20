Read when: writing tests for money/tax/auth logic, mocking something, or a test passes for the wrong reason.

# Testing

## 1. Test-first loop (when test-first applies)

1. Name the seam in one line: the public interface you test at. Test there, never against internals.
2. Write the test. Run it.
3. It must fail because the behaviour is missing, not because of a typo or an import error.
4. Write the least code that passes. Run again.
5. Test passed immediately: it tests existing behaviour. Fix the test, not the code.

## 2. A good test

One behaviour, public API only, a name that says what (not how), survives a refactor.

```typescript
// BAD: bypasses the interface
test("createUser saves to database", async () => {
  await createUser({ name: "Alice" });
  expect(await db.query("SELECT * FROM users WHERE name = ?", ["Alice"])).toBeDefined();
});
// GOOD: verifies through the interface
test("createUser makes user retrievable", async () => {
  const user = await createUser({ name: "Alice" });
  expect((await getUser(user.id)).name).toBe("Alice");
});
```

## 3. Anti-patterns and their tell

| Anti-pattern | Tell |
|---|---|
| Implementation-coupled | breaks on a refactor while behaviour is unchanged |
| Tautological | expected value recomputed like the code does: `expect(add(a,b)).toBe(a+b)` |
| Horizontal slicing | all tests written first, then all code |
| Asserting on a mock | the assertion checks the mock was called, not an outcome |
| Test-only methods in production classes | a method no production caller uses |
| Incomplete mock object | real call returns more fields than the mock; code breaks in production only. Mock the complete structure the real call returns |

## 4. Mocking

- Boundaries only: external API, time, randomness, sometimes the filesystem.
- Database: prefer a real test DB or PGLite over a DB mock.
- Inject dependencies so the boundary can be swapped.
- One function per external operation (`getInvoice`, `sendEmail`) rather than one generic fetcher; each is easy to stub.

## 5. After deepening a module

Delete the old shallow unit tests that tested the pieces now hidden behind the new interface. Do not layer new tests on top of them.

## 6. Type-level tests

`expectTypeOf` only counts under `vitest --typecheck` or in `.test-d.ts` files; otherwise it passes silently. Verify the project's setup before writing one.

## 7. Production safety

- No destructive test against production.
- A live check is unavoidable: use a scratch record, snapshot first, restore in `finally`, compare row counts after.

## 8. Gating

A checklist or verification pack that gates a merge does not ship in the same commit as the code it gates.

## 9. Scope while working

- Run the touched area's tests while working; the full suite once at the end.
- Long runs go to `haiku-darbininkas` with "return only failing lines".
