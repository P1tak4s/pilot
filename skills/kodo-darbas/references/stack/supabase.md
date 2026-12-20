Read the installed version in package.json first; API facts via Context7; this card holds only the traps.

## Rules
- RLS on every table in an exposed schema; RLS with zero policies silently returns nothing.
- Policies use `(select auth.uid()) = user_id`, not bare `auth.uid()` (evaluated once, not per row); index the columns policies filter on.
- `security definer` helpers: non-exposed schema, `set search_path = ''`, an auth check inside, `revoke execute` from `public`, `anon`, `authenticated`.
- pg-safeupdate rejects `update` / `delete` without `where`, also inside a definer RPC: test through the real RPC with a user JWT, not psql as superuser.
- Always `await` the query builder: an un-awaited builder never sends the request.
- Check the returned `error` on every call; PostgREST fails quietly and `data` is just `null`.
- Bulk insert with objects missing some keys writes NULL for them, skipping column defaults, unless `defaultToNull: false` (unverified: check Context7).
- Only the server sets lock / claim / status fields; the client must not be able to write them (column grants or RLS `with check`).
- Edge functions: `deno check` before deploy (`tsc` does not cover them); CORS allowed headers must include `apikey` and `authorization`.
- Edge time and memory limits exist only on the hosted runtime: test large payloads there.
- A per-name function deploy may upload only the entry file: list shared files explicitly or verify after deploy.
- Port 6543 is the transaction pooler (no session state, no named prepared statements); 5432 direct or session.
- Staging restores and dumps may not carry grants, triggers or storage policies: diff them after a restore.
- Health checks through the API gateway must send the project's `apikey`.
- Platform procedures (CLI, branching, migrations, MCP): skill `supabase`.

## Deep files
- `../deep/postgres/security-rls-basics.md`: open when writing a policy.
- `../deep/postgres/security-rls-performance.md`: open when an RLS table is slow.
- `../deep/postgres/security-privileges.md`: open when granting or revoking.
- `../deep/postgres/conn-pooling.md`, `conn-prepared-statements.md`: open when connecting from serverless code.
