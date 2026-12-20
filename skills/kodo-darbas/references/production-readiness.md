Read when: before a deploy, a migration, a change to staging or production data, or "is this ready for production".

# Production readiness

## 1. Deploy protocol

1. **Read the deploy script first.** Does it ship a commit, the working tree, or fixed paths from another checkout? Which files does a per-name deploy upload (often only the entry file, not shared modules)?
2. **Ship only what is pushed and current.** `git fetch`, compare with `origin`, push before deploying. Never deploy from a tree another session is editing.
3. **Name everything a partial deploy needs**, shared files included. Never run a "deploy all" from a branch behind `origin/main`: it ships old code over new.
4. **Run every runtime's check first.** `tsc` does not cover edge functions: `deno check` them.
5. **Check for running jobs** a restart would kill (imports, queues, paid batch work).
6. **Build with the right env present.** Grep the bundle for the expected API host before uploading; a build without `.env` is a blank page.
7. **Verify the artifact on the target:** commit SHA, file hash, bundle grep, a real request. Not CI colour, not a smoke test that would pass on the old version.
8. **Gates run before the ship step,** never after.
9. **Never copy a repo config over a live server file.** `diff` first, change the one line.

## 2. Staging

- Staging does not update itself. Compare schema, migrations, env and functions with production before trusting a smoke test there.
- Money, tax and accounting logic goes to staging first.

## 3. Migrations

- Expand, then contract: add the new shape, move readers and writers, remove the old one later. A rollback then needs no schema revert.
- A table existing does not prove the migration ran: check columns, functions, triggers.
- Dumps and restores lose grants, triggers and storage policies: verify those objects after.
- `alter table ... add constraint if not exists` is not valid Postgres. Use a `DO` block that checks `pg_constraint` first.
- Index on a live table: `create index concurrently` (outside a transaction; confirm with the stack card).
- Before deleting any hosted resource (database, bucket, project), dump its data first.

## 4. One-page checklist

| # | Check |
|---|---|
| 1 | Explicit timeout on every outbound HTTP / DB client |
| 2 | Object-level authorization: ownership of the requested id is checked, not just the role |
| 3 | Tenant isolation tested by swapping the tenant id in a real request |
| 4 | Retries capped with jitter; none on 4xx except 429; idempotency key on non-idempotent writes |
| 5 | No swallowed errors: every `catch` logs or rethrows, returned `error` objects are checked |
| 6 | Check-then-act races closed by a unique constraint, `select ... for update`, or a version column |
| 7 | Uploads limited by size and type |
| 8 | User-supplied URLs allow-listed (SSRF) |
| 9 | TLS verification never disabled |
| 10 | Secrets not in the repo or the client bundle (`VITE_` and `NEXT_PUBLIC_` are public) |
| 11 | Backups restore-tested, with the date of the last test |
| 12 | Rollback path written down |
| 13 | Access and error logs exist and actually show errors |
| 14 | No PII in logs |
| 15 | Graceful shutdown; health check uses the same auth as the app (e.g. the gateway `apikey`) |

## 5. Out of scope here

- Full security audit or pen test: `app-security` (if not listed: `pilot:security-audit`).
- Compliance (GDPR and similar) and accessibility audits are separate requests.

## 6. Audit report format

When asked "is this ready for production":
- Findings ranked **blocker** / **follow-up**, each with `path:line` and the fix.
- No numeric score.
- State which checks you could not verify and why.
