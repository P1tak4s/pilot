Read the installed version in package.json first; API facts via Context7; this card holds only the traps.

## Rules
- `db.query.*` exists only if `drizzle()` was given the schema metadata. 0.x (RQB v1): `drizzle(url, { schema })` plus per-table `relations()`. v1 (RQB v2): one `defineRelations` object passed as `drizzle(url, { relations })`. Verified, Drizzle relations v1-to-v2 guide.
- Production uses `drizzle-kit generate` + `migrate`, reviewed SQL in git; never `push` against production.
- Review generated migrations: renames can come out as drop + add, which loses data.
- Serverless: one client per process (module scope), not per request.
- MySQL has no `.returning()`.
- Neon HTTP driver: no interactive transactions; use `db.batch([...])`, which runs as one non-interactive transaction. Interactive transactions need the WebSocket driver or TCP. Verified, Drizzle Neon and batch docs.
- `db.batch` is driver-specific (Neon HTTP, D1, LibSQL and other HTTP drivers); check the driver before using it.
- v1 moved some import paths (e.g. `drizzle-orm/postgres/neon-http`); match the installed major version. Verified, Drizzle batch docs.
- Indexes and constraints go in the table's third argument, which returns an array in current versions.
- Validate inputs with Zod before the query; `drizzle-zod` / built-in schema helpers keep them in sync.
- The `sql` tagged template interpolates values as parameters; `sql.raw()` does not: never pass user input to it.
- An `update` or `delete` without `.where()` hits every row.

## Deep files
- `../deep/postgres/data-n-plus-one.md`: open when a loop runs one query per row.
- `../deep/postgres/schema-foreign-key-indexes.md`: open when adding a reference column.
- `../deep/postgres/data-upsert.md`: open before `onConflictDoUpdate`.
- `../deep/postgres/conn-pooling.md`, `conn-prepared-statements.md`: open when connecting through a pooler.
