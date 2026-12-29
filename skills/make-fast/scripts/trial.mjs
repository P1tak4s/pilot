#!/usr/bin/env node
// Proves a speed or memory change: profiles a command, edits happen in a private copy, base and edit run interleaved
// with an unchanged control, and only a verified patch can be applied. Zero dependencies, Node 20+ and git.
// Run without arguments for usage.
import { spawn, spawnSync } from 'node:child_process'
import { constants, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync, appendFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { homedir, tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const USAGE = `trial.mjs profile [--timeout s] -- <command>       where the time goes (Node commands)
trial.mjs start [options] -- <command>            measure the baseline, open a private copy to edit
    --add <file>     put a benchmark file into both copies as .pilot/<name> (not part of the patch)
    --with <path>    also copy this ignored path (.venv, a build folder, fixtures). node_modules is copied by itself
    --timeout <s>    limit for one run, default 300
trial.mjs verify <id> [options]                   same behaviour? really faster?
    --goal speed|memory   default speed
    --gain <percent>      least improvement worth having, default 5
    --runs <n>            runs per side, default 11 (5 when one run takes over 20 s)
    --check "<cmd>"       must pass before and after (tests, typecheck). Repeatable
    --same "<cmd>"        must print the same before and after (other inputs, edge cases). Repeatable
    --max-memory <percent>  memory growth allowed for a speed win, default 25
trial.mjs diff|apply|undo|clean <id>              apply works only on a verified, unchanged patch
trial.mjs list`

const WIN = process.platform === 'win32'
const HOME = process.env.PILOT_TRIALS ?? join(homedir(), '.claude', 'pilot', 'trials')
const MAX_OUTPUT = 64 * 1024 * 1024

class Stop extends Error {}
const stop = msg => { throw new Stop(msg) }

// ---------- numbers ----------
export const median = xs => {
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** 95% bootstrap interval of the median. Seeded, so the same samples always give the same verdict. */
export function interval(xs, rounds = 4000) {
  let seed = 0x9e3779b9
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const medians = Array.from({ length: rounds }, () => median(xs.map(() => xs[Math.floor(random() * xs.length)]))).sort((a, b) => a - b)
  return [medians[Math.floor(rounds * 0.025)], medians[Math.ceil(rounds * 0.975) - 1]]
}

/** Compares paired samples. The control is the base run again: how far it strays from 1 is the machine's noise. */
export function compare(base, control, edit, gain) {
  const ratio = median(base.map((b, i) => b / edit[i]))
  const [low, high] = interval(base.map((b, i) => b / edit[i]))
  const [cl, ch] = interval(base.map((b, i) => b / control[i]))
  const noise = Math.max(Math.abs(cl - 1), Math.abs(ch - 1))
  const threshold = 1 + Math.max(gain, noise)
  return { ratio, low, high, noise, threshold, better: low > threshold, worse: high < 1 - noise }
}

// ---------- running ----------
function run(argv, cwd, timeout, { shell = false, env = {} } = {}) {
  return new Promise((done, fail) => {
    const time = !WIN && existsSync('/usr/bin/time') && ['darwin', 'linux'].includes(process.platform)
    const tmp = time ? mkdtempSync(join(tmpdir(), 'pilot-time-')) : null
    const real = shell ? (WIN ? argv : ['/bin/sh', '-c', argv[0]]) : argv
    const [cmd, ...args] = time ? ['/usr/bin/time', process.platform === 'darwin' ? '-l' : '-v', '-o', join(tmp, 't'), ...real] : real
    const began = process.hrtime.bigint()
    const child = spawn(cmd, args, { cwd, env: { ...process.env, ...env, PWD: cwd }, stdio: ['ignore', 'pipe', 'pipe'], detached: !WIN, shell: WIN })
    const out = [], err = []
    let size = 0, reason = null
    const kill = why => {
      reason ??= why
      if (WIN) spawnSync('taskkill', ['/pid', String(child.pid), '/t', '/f'])
      else try { process.kill(-child.pid, 'SIGKILL') } catch {}
    }
    const timer = setTimeout(() => kill(`no result after ${timeout} s`), timeout * 1000)
    child.stdout.on('data', d => { size += d.length; if (size > MAX_OUTPUT) kill('more than 64 MB of output'); else out.push(d) })
    child.stderr.on('data', d => { err.push(d); if (err.length > 200) err.shift() })
    child.on('error', e => { clearTimeout(timer); if (tmp) rmSync(tmp, { recursive: true, force: true }); fail(new Stop(`cannot run ${argv[0]}: ${e.message}`)) })
    child.on('close', code => {
      const ms = Number(process.hrtime.bigint() - began) / 1e6
      clearTimeout(timer)
      let rss = null
      if (tmp) {
        const t = existsSync(join(tmp, 't')) ? readFileSync(join(tmp, 't'), 'utf8') : ''
        const mac = t.match(/(\d+)\s+maximum resident set size/), gnu = t.match(/Maximum resident set size \(kbytes\): (\d+)/)
        rss = mac ? Number(mac[1]) : gnu ? Number(gnu[1]) * 1024 : null
        rmSync(tmp, { recursive: true, force: true })
      }
      // Each copy has its own path; a program that prints it did not change behaviour.
      const text = Buffer.concat(out).toString('latin1').replaceAll(Buffer.from(cwd).toString('latin1'), '<dir>')
      done({ ms, rss, code, reason, text, err: Buffer.concat(err).toString().slice(-1500) })
    })
  })
}

const failed = r => r.reason ?? (r.code === 0 ? null : `exit code ${r.code}\n${r.err}`)

function firstDifference(a, b) {
  const x = a.split('\n'), y = b.split('\n')
  const i = x.findIndex((l, n) => l !== y[n]), n = i < 0 ? x.length : i
  return `line ${n + 1}: ${JSON.stringify((x[n] ?? '(end)').slice(0, 160))} -> ${JSON.stringify((y[n] ?? '(end)').slice(0, 160))}`
}

// ---------- copies ----------
const GIT = ['-c', 'core.quotePath=false', '-c', 'core.autocrlf=false', '-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', '-c', 'user.name=pilot', '-c', 'user.email=pilot@localhost']
function git(cwd, args, { input, ok = false } = {}) {
  const r = spawnSync('git', [...GIT, ...args], { cwd, input, maxBuffer: 1024 * 1024 * 1024 })
  if (r.status !== 0 && !ok) stop(`git ${args[0]} failed in ${cwd}: ${r.stderr}`)
  return r
}
const names = (cwd, args) => git(cwd, args).stdout.toString().split('\0').filter(Boolean)
const clone = (from, to) => cpSync(from, to, { recursive: true, verbatimSymlinks: true, mode: constants.COPYFILE_FICLONE, preserveTimestamps: true })

function copyProject(top, dir, files, deps, add) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  for (const f of files) { mkdirSync(dirname(join(dir, f)), { recursive: true }); clone(join(top, f), join(dir, f)) }
  git(dir, ['init', '-q'])
  git(dir, ['add', '-f', '--pathspec-from-file=-', '--pathspec-file-nul'], { input: files.map(f => `:(literal)${f}`).join('\0') })
  git(dir, ['commit', '-q', '--allow-empty', '-m', 'snapshot'])
  appendFileSync(join(dir, '.git', 'info', 'exclude'), ['', 'node_modules', '/.pilot/', ...deps.map(d => `/${d}`), ''].join('\n'))
  for (const d of deps) { mkdirSync(dirname(join(dir, d)), { recursive: true }); clone(join(top, d), join(dir, d)) }
  for (const a of add) { mkdirSync(join(dir, '.pilot'), { recursive: true }); clone(a, join(dir, '.pilot', basename(a))) }
}

/** Files that differ from the snapshot and are not ignored. */
const touched = dir => [...new Set([...names(dir, ['diff', '--no-renames', '--name-only', '-z', 'HEAD']), ...names(dir, ['ls-files', '-z', '-o', '--exclude-standard'])])]

/** The edit as a patch. Files the workload itself writes (they changed in the untouched base too) are left out. */
function draft(t) {
  const written = new Set(touched(t.base)), files = touched(t.edit).filter(f => !written.has(f))
  if (!files.length) return { files, patch: Buffer.alloc(0) }
  const spec = files.map(f => `:(literal)${f}`)
  git(t.edit, ['add', '-N', '--', ...spec])
  return { files, patch: git(t.edit, ['diff', '--no-renames', '--no-ext-diff', '--no-textconv', '--binary', 'HEAD', '--', ...spec]).stdout }
}

const hash = b => createHash('sha256').update(b).digest('hex')
const bytes = p => (existsSync(p) && lstatSync(p).isFile() ? readFileSync(p) : null)
const same = (a, b) => (a === null || b === null ? a === b : a.equals(b))

const file = id => join(HOME, `${id}.json`)
const save = t => { mkdirSync(HOME, { recursive: true, mode: 0o700 }); writeFileSync(file(t.id), JSON.stringify(t, null, 2), { mode: 0o600 }) }
function load(id) {
  if (!id || !/^[a-z0-9-]+$/i.test(id) || !existsSync(file(id))) stop(`no trial "${id ?? ''}". See: trial.mjs list`)
  return JSON.parse(readFileSync(file(id), 'utf8'))
}

const ms = x => (x >= 1000 ? `${(x / 1000).toFixed(2)} s` : `${x.toFixed(0)} ms`)
const mb = x => (x ? `${(x / 1048576).toFixed(1)} MB` : 'not measured')
const percent = x => `${(x * 100).toFixed(1)}%`

// ---------- commands ----------
async function profile(o, argv) {
  const dir = mkdtempSync(join(tmpdir(), 'pilot-prof-'))
  try {
    const cwd = realpathSync('.')
    const r = await run(argv, cwd, o.timeout, { env: { NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --cpu-prof --cpu-prof-dir=${JSON.stringify(dir)}`.trim() } })
    if (failed(r)) stop(`the command failed: ${failed(r)}`)
    const self = new Map()
    let total = 0
    for (const f of readdirSync(dir).filter(f => f.endsWith('.cpuprofile'))) {
      const p = JSON.parse(readFileSync(join(dir, f), 'utf8')), nodes = new Map(p.nodes.map(n => [n.id, n]))
      p.samples.forEach((id, i) => {
        const c = nodes.get(id).callFrame, d = Math.max(0, p.timeDeltas[i])
        if (c.functionName === '(idle)') return
        total += d
        const path = c.url.startsWith('file://') ? relative(cwd, fileURLToPath(c.url)) : c.url
        const key = `${c.functionName || '(anonymous)'}  ${path ? `${path}:${c.lineNumber + 1}` : '(runtime)'}`
        self.set(key, (self.get(key) ?? 0) + d)
      })
    }
    if (!total) stop('no profile was written: not a Node command. See references/hotspots.md for other stacks')
    console.log(`wall ${ms(r.ms)}, CPU samples ${ms(total / 1000)}, peak memory ${mb(r.rss)}\nself time by function:`)
    for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(`${percent(v / total).padStart(6)}  ${ms(v / 1000).padStart(8)}  ${k}`)
    if (total / 1000 < r.ms * 0.5) console.log('Most of the wall time is waiting (disk, network, child processes), not CPU: look at I/O first.')
  } finally { rmSync(dir, { recursive: true, force: true }) }
}

async function start(o, argv) {
  const here = realpathSync('.')
  const found = git(here, ['rev-parse', '--show-toplevel'], { ok: true })
  if (found.status !== 0) stop('this folder is not in a git repository')
  const top = realpathSync(found.stdout.toString().trim()), sub = relative(top, here)
  const listed = names(top, ['ls-files', '-z', '-co', '--exclude-standard'])
  const present = [...new Set(listed)].filter(f => { try { lstatSync(join(top, f)); return true } catch { return false } })
  const files = present.filter(f => !lstatSync(join(top, f)).isDirectory()), modules = present.filter(f => !files.includes(f))
  const packages = new Set(files.filter(f => basename(f) === 'package.json').map(dirname).concat('.'))
  const deps = [...packages].map(d => join(d, 'node_modules')).filter(d => existsSync(join(top, d)))
  for (const w of o.with) {
    const p = relative(top, resolve(w))
    if (!p || p.startsWith('..') || isAbsolute(p) || !existsSync(join(top, p))) stop(`--with ${w}: not a path inside the repository`)
    deps.push(p)
  }
  for (const a of o.add) if (!existsSync(a)) stop(`--add ${a}: no such file`)
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'pilot-trial-')))
  const id = basename(root).replace('pilot-trial-', '')
  const t = { id, top, sub, root, base: join(root, 'base'), edit: join(root, 'edit'), argv, timeout: o.timeout, state: 'open' }
  try {
    copyProject(top, t.base, files, deps, o.add)
    copyProject(top, t.edit, files, deps, o.add)
    const runs = []
    for (let i = 0; i < 3; i++) {
      const r = await run(argv, join(t.base, sub), o.timeout)
      if (failed(r)) stop(`the command fails in a clean copy: ${failed(r)}\nIgnored files are not copied; add what it needs with --with <path>.`)
      runs.push(r)
    }
    if (runs.some(r => r.text !== runs[0].text)) stop(`the output changes from run to run, so behaviour cannot be compared. Fix the seed, clock or order, or do not print timings.\n${firstDifference(runs[0].text, runs.find(r => r.text !== runs[0].text).text)}`)
    t.baseline = { ms: median(runs.map(r => r.ms)), rss: runs[0].rss && median(runs.map(r => r.rss)) }
    save(t)
    console.log(`trial ${id}\nbaseline: ${ms(t.baseline.ms)}, peak memory ${mb(t.baseline.rss)}\nedit only here: ${t.edit}`)
    if (!runs[0].text.trim()) console.log('WARNING: the command prints nothing, so only its exit code and written files are compared. Print the result or a checksum of it.')
    if (t.baseline.ms < 100) console.log('WARNING: under 100 ms this mostly measures process start. Use a larger input or loop the work.')
    const written = touched(t.base)
    if (written.length) console.log(`the command writes files, they will be compared too: ${written.slice(0, 10).join(', ')}`)
    if (modules.length) console.log(`not copied (submodules): ${modules.join(', ')}`)
  } catch (e) { rmSync(root, { recursive: true, force: true }); throw e }
}

async function verify(o, id) {
  const t = load(id)
  if (t.state === 'applied') stop('this trial is already applied; undo it or start a new one')
  const { files, patch } = draft(t)
  if (!files.length) stop(`nothing is edited yet in ${t.edit}`)
  const finish = (verdict, why, more = {}) => {
    Object.assign(t, { state: verdict, why, goal: o.goal, files, patchHash: hash(patch), ...more })
    writeFileSync(join(t.root, 'verified.patch'), patch)
    save(t)
    console.log(`${verdict.toUpperCase()}: ${why}\nfiles: ${files.join(', ')}`)
    process.exitCode = verdict === 'verified' ? 0 : 3
  }
  const at = { base: join(t.base, t.sub), edit: join(t.edit, t.sub) }

  for (const c of o.check) {
    const b = await run([c], at.base, t.timeout, { shell: true })
    if (failed(b)) return finish('inconclusive', `check "${c}" already fails before the change: ${failed(b)}`)
    const e = await run([c], at.edit, t.timeout, { shell: true })
    if (failed(e)) return finish('rejected', `check "${c}" fails after the change: ${failed(e)}\n${e.text.slice(-1500)}`)
  }
  for (const c of o.same) {
    const b = await run([c], at.base, t.timeout, { shell: true }), e = await run([c], at.edit, t.timeout, { shell: true })
    if (b.reason || e.reason) return finish('inconclusive', `"${c}": ${b.reason ?? e.reason}`)
    if (b.code !== e.code) return finish('rejected', `"${c}": exit code ${b.code} -> ${e.code}\n${e.err}`)
    if (b.text !== e.text) return finish('rejected', `"${c}" prints something else: ${firstDifference(b.text, e.text)}`)
  }

  const s = { base: [], control: [], edit: [] }, m = { base: [], control: [], edit: [] }
  const reference = await run(t.argv, at.base, t.timeout)
  if (failed(reference)) return finish('inconclusive', `the original command now fails: ${failed(reference)}`)
  const once = async side => {
    const r = await run(t.argv, side === 'edit' ? at.edit : at.base, t.timeout)
    if (side !== 'edit' && (failed(r) || r.text !== reference.text)) return { verdict: 'inconclusive', why: 'the original command is not repeatable: its output changed between runs' }
    if (failed(r)) return { verdict: 'rejected', why: `the edited version fails: ${failed(r)}` }
    if (r.text !== reference.text) return { verdict: 'rejected', why: `the output changed: ${firstDifference(reference.text, r.text)}` }
    return r
  }
  const warm = await once('edit')
  if (warm.verdict) return finish(warm.verdict, warm.why)
  const sides = ['base', 'control', 'edit']
  const sample = async until => {
    while (s.base.length < until) {
      const k = s.base.length
      for (let i = 0; i < 3; i++) {
        const side = sides[(i + k) % 3], r = await once(side) // rotate the order, so drift and warm caches hit all sides
        if (r.verdict) return r
        s[side].push(r.ms); m[side].push(r.rss)
      }
    }
  }
  const hasMemory = () => sides.every(x => m[x].every(Boolean))
  const judge = () => ({
    time: compare(s.base, s.control, s.edit, o.goal === 'speed' ? o.gain : 0.05),
    memory: hasMemory() ? compare(m.base, m.control, m.edit, o.goal === 'memory' ? o.gain : 0.05) : null,
  })
  let bad = await sample(o.runs ?? (reference.ms > 20000 ? 5 : 11))
  if (bad) return finish(bad.verdict, bad.why)
  let r = judge()
  const main = () => (o.goal === 'memory' ? r.memory : r.time)
  if (!main()) return finish('inconclusive', 'peak memory cannot be measured here (needs /usr/bin/time)')
  // One extension, only when the first look is promising but not certain. Never "run until it passes".
  if (!o.runs && !main().better && main().ratio > 1 + o.gain && reference.ms <= 20000) {
    bad = await sample(21)
    if (bad) return finish(bad.verdict, bad.why)
    r = judge()
  }
  for (const f of touched(t.base)) if (!same(bytes(join(t.base, f)), bytes(join(t.edit, f)))) return finish('rejected', `the command now writes something else to ${f}`)
  if (hash(draft(t).patch) !== hash(patch)) return finish('inconclusive', 'the edit changed while it was being measured (or the command rewrites the edited file); verify again')

  const line = (name, c, a, show) => `${name}: ${show(median(a.base))} -> ${show(median(a.edit))}, ${c.ratio.toFixed(2)}x (95% ${c.low.toFixed(2)} to ${c.high.toFixed(2)}, needed over ${c.threshold.toFixed(2)}, noise ${percent(c.noise)})`
  console.log(line('time', r.time, s, ms))
  console.log(r.memory ? line('peak memory', r.memory, m, mb) : 'peak memory: not measured')
  console.log(`${s.base.length} runs per side, interleaved with an unchanged control`)
  const result = { result: { ...r, runs: s.base.length, samples: { time: s, memory: m } } }
  const c = main(), what = o.goal === 'memory' ? 'memory use' : 'time'
  if (c.worse) return finish('rejected', `${what} got worse`, result)
  if (!c.better) return finish('inconclusive', `the ${what} gain is not separable from noise or under the ${percent(o.gain)} minimum`, result)
  if (o.goal === 'memory' && r.time.low < 0.95) return finish('rejected', 'memory fell, but the run may be more than 5% slower', result)
  if (o.goal === 'speed' && r.memory && 1 / r.memory.ratio > 1 + o.maxMemory) return finish('rejected', `faster, but peak memory grew by ${percent(1 / r.memory.ratio - 1)} (limit ${percent(o.maxMemory)}, --max-memory)`, result)
  finish('verified', `${c.ratio.toFixed(2)}x better ${what}, same output`, result)
}

function apply(id, back) {
  const t = load(id), saved = join(t.root, 'verified.patch')
  if (back ? t.state !== 'applied' : t.state !== 'verified') stop(back ? 'this trial is not applied' : `only a verified trial can be applied; this one is "${t.state}"${t.why ? `: ${t.why}` : ''}`)
  if (!existsSync(saved)) stop(`the trial's files are gone from ${t.root}`)
  const patch = readFileSync(saved)
  if (hash(patch) !== t.patchHash) stop('the saved patch was changed after it was verified')
  if (!back && hash(draft(t).patch) !== t.patchHash) stop('the copy was edited after it was verified; verify again')
  const from = back ? t.edit : t.base
  const moved = t.files.filter(f => !same(bytes(join(from, f)), bytes(join(t.top, f))))
  if (moved.length) stop(`changed in the project since then, nothing was touched: ${moved.join(', ')}`)
  git(t.top, ['apply', '--whitespace=nowarn', ...(back ? ['-R'] : []), '-'], { input: patch })
  t.state = back ? 'verified' : 'applied'
  save(t)
  console.log(`${back ? 'undone' : 'applied, not committed'}: ${t.files.join(', ')}`)
}

function clean(id) {
  const t = load(id)
  // Only ever delete a folder this script made.
  if (basename(t.root) !== `pilot-trial-${t.id}` || dirname(t.root) !== realpathSync(tmpdir())) stop(`will not delete ${t.root}`)
  rmSync(t.root, { recursive: true, force: true })
  rmSync(file(id))
  console.log(`removed ${id}`)
}

function options(args) {
  const o = { goal: 'speed', gain: 0.05, runs: null, check: [], same: [], add: [], with: [], timeout: 300, maxMemory: 0.25 }, rest = []
  const number = (k, v, min) => { const n = Number(v); if (v === undefined || !Number.isFinite(n) || n < min) stop(`${k} needs a number of at least ${min}`); return n }
  while (args.length) {
    const a = args.shift()
    if (!a.startsWith('--')) { rest.push(a); continue }
    const v = args.shift()
    if (v === undefined) stop(`${a} needs a value`)
    if (a === '--goal') { if (!['speed', 'memory'].includes(v)) stop('--goal is speed or memory'); o.goal = v }
    else if (a === '--gain') o.gain = number(a, v, 0) / 100
    else if (a === '--max-memory') o.maxMemory = number(a, v, 0) / 100
    else if (a === '--runs') o.runs = Math.floor(number(a, v, 5))
    else if (a === '--timeout') o.timeout = number(a, v, 1)
    else if (['--check', '--same', '--with'].includes(a)) o[a.slice(2)].push(v)
    else if (a === '--add') o.add.push(resolve(v))
    else stop(`unknown option ${a}`)
  }
  return { o, rest }
}

async function main() {
  const all = process.argv.slice(2), cut = all.indexOf('--')
  const argv = cut < 0 ? [] : all.slice(cut + 1)
  const [mode, ...tail] = cut < 0 ? all : all.slice(0, cut)
  const { o, rest } = options(tail)
  if (['profile', 'start'].includes(mode)) {
    if (!argv.length) stop(`${mode} needs a command after --`)
    return mode === 'profile' ? profile(o, argv) : start(o, argv)
  }
  if (mode === 'verify') return verify(o, rest[0])
  if (mode === 'apply' || mode === 'undo') return apply(rest[0], mode === 'undo')
  if (mode === 'diff') return void process.stdout.write(draft(load(rest[0])).patch)
  if (mode === 'clean') return clean(rest[0])
  if (mode === 'list') {
    for (const f of existsSync(HOME) ? readdirSync(HOME).filter(f => f.endsWith('.json')) : []) {
      const t = JSON.parse(readFileSync(join(HOME, f), 'utf8'))
      console.log(`${t.id}  ${t.state}${existsSync(t.root) ? '' : ' (files gone)'}  ${t.top}  ${t.argv.join(' ')}`)
    }
    return
  }
  console.log(USAGE)
  if (mode) process.exitCode = 2
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  main().catch(e => { console.error(e instanceof Stop ? `trial: ${e.message}` : e); process.exitCode = 2 })
}
