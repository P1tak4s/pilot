Read when: the slow thing is not a Node command, or it is an endpoint, query, page, bundle or leak.

# Measuring by kind

Whatever the kind, end with a repeatable command where you can, and prove the edit with `trial.mjs start` and `verify`.

## Other languages
Look up the current flags in the tool's docs if one fails.

| Stack | Profile |
|---|---|
| Python | `python -m cProfile -s tottime app.py`; running process: `py-spy top --pid <pid>` |
| Go | `go test -bench . -cpuprofile cpu.out`, then `go tool pprof -top cpu.out` |
| Rust, C, C++ | release build with debug symbols, then `samply record ./app` or `perf record` |
| Anything on a Mac | `sample <pid> 5` |

Compiled code: put the build in the command, or build in both copies with `--check "<build>"` (checks run before the
timing) and time only the binary. A virtualenv with an editable install points back to the original project, so the edit
would not be measured: set `PYTHONPATH` to the copy or install inside it.

## SQL (Postgres, Supabase)
- Find the query first: `pg_stat_statements` by total time, not by the slowest single run.
- `explain (analyze, buffers)` **runs** the statement. Wrap writes in `begin; ... rollback;` and stay off production.
- Read it for: a sequential scan that throws most rows away, estimated and actual rows far apart, a nested loop with
  many loops, a sort that spills to disk.
- Test with a production-sized table; on 100 rows every plan looks fine. RLS counts: test as the role the app uses, and
  write `(select auth.uid())` rather than `auth.uid()` per row.
- An index slows writes and takes space: name the query it serves. In production create it `concurrently`.
- The same query many times in one request (N+1) is fixed in the code, not with an index.

## HTTP endpoint
- Split the time first: `curl -s -o /dev/null -w '%{time_connect} %{time_starttransfer} %{time_total}\n' <url>`, about 20
  times, against a local or staging server. Report the median and the slowest, not the best.
- For a trial, use a script that starts the server, sends fixed requests, prints the bodies and stops it. Take a free
  port each time.
- Then look for: waits one after another, queries in a loop, large JSON the client does not use, missing compression.

## Web page
- The person's experience is LCP, INP and CLS. Field data (CrUX, Search Console) says whether there is a problem;
  Lighthouse on a throttled phone profile says why. Take the median of 5 Lighthouse runs, since one run swings a lot.
- Usual causes: a large unoptimised hero image, render-blocking scripts and fonts, third-party tags, too much
  JavaScript, layout reading and writing in a loop.
- React: record with the DevTools Profiler before adding `memo`; most wasted renders come from state kept too high.

## Build output size
- Compare what is sent: `find dist -name '*.js' -exec gzip -c {} \; | wc -c` before and after a clean build.
- Look for: a whole library for one function, two versions of one package (`npm ls <pkg>`), source maps or test data
  shipped, code only one route needs.

## Growing memory (leak)
- High is not a leak; growing is. Run the same action 10, 100 and 1000 times after a warm-up and force garbage
  collection before each reading (`node --expose-gc`, `global.gc()`, `process.memoryUsage().heapUsed`).
- Flat after warm-up: a cache or the allocator. Rising by the same amount each time: a leak.
- Two heap snapshots (`node --heapsnapshot-signal=SIGUSR2`), compared by what grew. Usual causes: listeners and timers
  never removed, a `Map` cache with no limit, closures kept in a module-level list.
- Peak memory in one run is a different problem: `--goal memory`, usually fixed by streaming instead of loading it all.

## "Did this get slower?"
Work in a separate worktree on the **old** commit: `trial start` there, copy the new version of the changed files into
the printed folder, `verify`. Then "got worse" is a confirmed regression. Several commits: `git bisect` with the command.
