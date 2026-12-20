Read the installed version in package.json first; API facts via Context7; this card holds only the traps.

## Rules
- Index every FK column (Postgres does not); composite index: equality columns first, range last.
- Partial index repeats the query's predicate; `include (...)` for covering indexes.
- GIN for jsonb, arrays, tsvector; `jsonb_path_ops` when only `@>` is used.
- Keyset pagination (`where id > $last order by id limit n`), not large `offset`.
- Batches: `where id = any($1::bigint[])`, not one query per id.
- Upsert: `on conflict (...) do update set x = excluded.x`.
- Queue claim: `for update skip locked` inside one `update ... returning`.
- Lock rows in a consistent order to avoid deadlocks; keep transactions short.
- Types: `bigint generated always as identity`, `text`, `timestamptz`, `numeric` for money. UUIDv7 keys: built-in `uuidv7()` from Postgres 18 (verified, PG 18 docs); older versions generate them in the app or via an extension.
- `set local statement_timeout` in risky transactions.
- Session state (`set app.x`, `set role`) leaks across pooled connections unless it is `set local` inside a transaction.
- Transaction pooling breaks named prepared statements.
- `create index concurrently` on live tables; it cannot run inside a transaction block, so not inside a wrapped migration (unverified: check Context7).
- Read plans with `explain (analyze, buffers)`; watch "Rows Removed by Filter" and estimate vs actual rows.
- After a server move or new instance, check stock settings (`random_page_cost` for SSD, log level) and that errors reach the logs.

## Deep files: open the one the task touches
- Indexes: `../deep/postgres/query-missing-indexes.md`, `query-composite-indexes.md`, `query-partial-indexes.md`, `query-covering-indexes.md`, `query-index-types.md`, `schema-foreign-key-indexes.md`, `advanced-jsonb-indexing.md`, `advanced-full-text-search.md`.
- Schema: `../deep/postgres/schema-primary-keys.md`, `schema-data-types.md`, `schema-constraints.md`, `schema-lowercase-identifiers.md`, `schema-partitioning.md` (only for very large tables).
- Data access: `../deep/postgres/data-pagination.md`, `data-batch-inserts.md`, `data-n-plus-one.md`, `data-upsert.md`.
- Locks: `../deep/postgres/lock-short-transactions.md`, `lock-deadlock-prevention.md`, `lock-skip-locked.md`, `lock-advisory.md`.
- Connections: `../deep/postgres/conn-pooling.md`, `conn-limits.md`, `conn-idle-timeout.md`, `conn-prepared-statements.md`.
- Slow queries: `../deep/postgres/monitor-explain-analyze.md`, `monitor-pg-stat-statements.md`, `monitor-vacuum-analyze.md`.
- Access: `../deep/postgres/security-privileges.md`, `security-rls-basics.md`, `security-rls-performance.md`.
