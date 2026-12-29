Read when: a bug's cause is not visible in the error, a flaky test, a performance regression, or a second fix failed.

# Debugging hard bugs

Redaction first: before showing any command output or captured request, replace secrets (keys, tokens, cookies, passwords) with `<REDACTED>`.

## 1. Check the usual suspects (silent failures)

Most hard bugs here were one of these. Check before theorising.

- Lazy query builder never awaited: `void supabase.from().update()` sends nothing.
- Error swallowed: empty `catch`, `console.error` followed by a generic toast, PostgREST / RPC `error` object never checked.
- Logs that cannot show it: DB `log_min_messages=fatal`, a vhost without an access log, an empty `grep ERROR` that proves nothing.
- A 200 that is not success: an SSO login page behind `curl -L`, `wp_mail` returning true, CI green on an older commit.
- CORS preflight missing an allowed header (`apikey`): generic client error and no function log at all.
- Limits that exist only on the server: edge worker time and memory, `pg_net` timeout.
- Wrong label: a 429 reported as "unreadable content"; OpenAI `json_object` plus a token cap returns HTTP 400, not `finish_reason: length`.
- Bulk insert writing NULL instead of the column default for keys missing in some rows.
- Dates: `new Date(y, m, 1).toISOString()` shifts to the previous month in Europe/Vilnius.
- Environment: iCloud-synced files reading as empty; a browser extension or auto-translate (reproduce in incognito).
- After a server move or dump/restore: triggers, grants and storage RLS policies missing.

## 2. Build the loop

Pick the first that reaches the bug:

1. Failing test at the seam that reaches the bug.
2. `curl` against the dev server.
3. CLI with fixture input, output diffed against a known-good result.
4. Headless browser script.
5. Replay of a captured request.
6. Throwaway harness around one function.
7. Fuzz loop, for "sometimes wrong".
8. `git bisect run <cmd>`, when it worked before.
9. Differential: old vs new implementation on the same input.

The loop is done when it is red on the user's exact symptom, deterministic, takes seconds not minutes, runs unattended, and you have run it once.

**Flaky:** raise the reproduction rate (loop 100 times, add load, narrow the timing) until it is debuggable. In tests, replace `sleep` with polling for the condition plus a timeout.

**Cannot build a loop:** stop. List what you tried, then ask for environment access, a captured artifact, or permission to instrument production.

**Minimise:** cut inputs one at a time while it stays red.

## 3. Hypotheses

- Write 3 to 5, ranked, each with a prediction: "if X is the cause, changing Y makes it disappear". No prediction, no hypothesis.
- Show the list in one message and continue without waiting for a reply.
- Test the top one by changing one variable. Record what each test ruled out.

## 4. Trace backward

- Never fix where the error appears. Walk the call chain up to where the bad value was born and fix there.
- Several components (client, API, DB, worker): log at each boundary in one run, then dig only into the component where the value first goes wrong.

## 5. Performance

Load `pilot:make-fast`: it profiles, tries the edit in a private copy and proves the gain. It did not use to be slow: bisect to the commit first. Logs are the wrong tool for "slow".

## 6. Fix

- Regression test at a seam that exercises the real pattern.
- No such seam exists: report that as a finding. Do not write a shallow test that passes either way.

## 7. Three failed fixes

Stop. Write what each attempt ruled out, then question the design with the user. No fourth patch.

## 8. Cleanup

- Original repro command is green.
- `[DEBUG-` tagged logs gone (`rg '\[DEBUG-'` returns nothing).
- Throwaway harness deleted.
- The confirmed cause is stated in the commit message body.
