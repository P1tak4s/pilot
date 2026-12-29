// End-to-end checks of trial.mjs on throwaway repos: real win, fake win, changed output, stale project, undo.
//   node --test skills/make-fast/scripts/trial.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compare, median } from './trial.mjs'

const SCRIPT = fileURLToPath(new URL('./trial.mjs', import.meta.url))
const SLOW = `export function unique(xs) {\n  const out = []\n  for (const x of xs) if (!out.includes(x)) out.push(x)\n  return out\n}\n`
const FAST = `export function unique(xs) {\n  return [...new Set(xs)]\n}\n`
const BENCH = `import { unique } from './lib.mjs'\nconst xs = Array.from({ length: 40000 }, (_, i) => (i * 7919) % 15000)\nconst r = unique(xs)\nconsole.log(r.length, r.slice(0, 5).join())\n`

function project(files = {}) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'trial-test-')))
  const env = { ...process.env, PILOT_TRIALS: join(dir, '..', `${dir.split('/').pop()}-state`) }
  for (const [f, text] of Object.entries({ 'lib.mjs': SLOW, 'bench.mjs': BENCH, '.gitignore': '.env\n', '.env': 'SECRET=1\n', ...files })) writeFileSync(join(dir, f), text)
  execFileSync('git', ['init', '-q'], { cwd: dir })
  const cli = (...args) => new Promise(done => {
    const c = spawn(process.execPath, [SCRIPT, ...args], { cwd: dir, env })
    let out = ''
    c.stdout.on('data', d => (out += d)); c.stderr.on('data', d => (out += d))
    c.on('close', code => done({ code, out }))
  })
  const open = async (...args) => {
    const r = await cli('start', ...args)
    assert.equal(r.code, 0, r.out)
    return { id: r.out.match(/^trial (\S+)/)[1], edit: r.out.match(/edit only here: (.+)/)[1] }
  }
  return { dir, cli, open }
}

test('a real gain needs to beat the noise of the control', () => {
  assert.equal(median([3, 1, 2]), 2)
  const base = [100, 102, 98, 101, 99, 100, 103], control = [101, 100, 99, 100, 100, 101, 102]
  assert.equal(compare(base, control, base.map(x => x / 2), 0.05).better, true)
  assert.equal(compare(base, control, base.map(x => x / 1.02), 0.05).better, false)
  assert.equal(compare(base, base.map((x, i) => (i % 2 ? x * 2 : x / 2)), base.map(x => x / 1.3), 0.05).better, false)
  assert.equal(compare(base, control, base.map(x => x * 2), 0.05).worse, true)
})

test('verified edit applies and undoes; .env stays out of the copies', async () => {
  const p = project(), t = await p.open('--', 'node', 'bench.mjs')
  assert.equal(existsSync(join(t.edit, '.env')), false)
  assert.match((await p.cli('verify', t.id)).out, /nothing is edited/)
  assert.equal((await p.cli('apply', t.id)).code, 2)
  writeFileSync(join(t.edit, 'lib.mjs'), FAST)
  const v = await p.cli('verify', t.id, '--runs', '7', '--same', `node -e "import('./lib.mjs').then(m => console.log(m.unique([])))"`)
  assert.equal(v.code, 0, v.out)
  assert.match(v.out, /VERIFIED/)
  assert.equal(readFileSync(join(p.dir, 'lib.mjs'), 'utf8'), SLOW)
  assert.equal((await p.cli('apply', t.id)).code, 0)
  assert.equal(readFileSync(join(p.dir, 'lib.mjs'), 'utf8'), FAST)
  assert.equal((await p.cli('undo', t.id)).code, 0)
  assert.equal(readFileSync(join(p.dir, 'lib.mjs'), 'utf8'), SLOW)
  writeFileSync(join(p.dir, 'lib.mjs'), `${SLOW}// someone else\n`)
  assert.match((await p.cli('apply', t.id)).out, /nothing was touched/)
  writeFileSync(join(p.dir, 'lib.mjs'), SLOW)
  writeFileSync(join(t.edit, 'lib.mjs'), `${FAST}// later\n`)
  assert.match((await p.cli('apply', t.id)).out, /verify again/)
  assert.equal((await p.cli('clean', t.id)).code, 0)
  assert.equal(existsSync(t.edit), false)
})

test('changed output, hidden edge case, failing check and a no-op edit are not verified', async () => {
  const p = project(), t = await p.open('--', 'node', 'bench.mjs')
  const lib = join(t.edit, 'lib.mjs')
  writeFileSync(lib, FAST.replace('[...new Set(xs)]', '[...new Set(xs)].sort()'))
  assert.match((await p.cli('verify', t.id)).out, /REJECTED: the output changed/)
  writeFileSync(lib, FAST.replace('return', 'if (!xs.length) return null\n  return'))
  const edge = `node -e "import('./lib.mjs').then(m => console.log(m.unique([])))"`
  assert.match((await p.cli('verify', t.id, '--same', edge)).out, /REJECTED: .*prints something else/s)
  writeFileSync(lib, FAST)
  assert.match((await p.cli('verify', t.id, '--check', 'grep -q includes lib.mjs')).out, /REJECTED: check/)
  assert.match((await p.cli('verify', t.id, '--check', 'false')).out, /INCONCLUSIVE: check/)
  writeFileSync(lib, `${SLOW}// same speed\n`)
  const v = await p.cli('verify', t.id, '--runs', '7')
  assert.equal(v.code, 3, v.out)
  await p.cli('clean', t.id)
})

test('files the command writes are compared and kept out of the patch; --add works', async () => {
  const p = project(), extra = join(realpathSync(mkdtempSync(join(tmpdir(), 'trial-bench-'))), 'b.mjs')
  writeFileSync(extra, `import { writeFileSync } from 'node:fs'\nimport { unique } from '../lib.mjs'\nwriteFileSync('out.txt', unique(Array.from({ length: 40000 }, (_, i) => i % 15000)).join())\n`)
  const t = await p.open('--add', extra, '--', 'node', '.pilot/b.mjs')
  writeFileSync(join(t.edit, 'lib.mjs'), FAST)
  const v = await p.cli('verify', t.id, '--runs', '7')
  assert.match(v.out, /VERIFIED[^]*files: lib\.mjs\n/)
  writeFileSync(join(t.edit, 'lib.mjs'), FAST.replace('new Set(xs)', 'new Set(xs), 1'))
  assert.match((await p.cli('verify', t.id, '--runs', '7')).out, /REJECTED: the command now writes something else to out\.txt/)
  await p.cli('clean', t.id)
})

test('start refuses output that changes from run to run; profile names the hot function', async () => {
  const p = project({ 'random.mjs': 'console.log(Math.random())\n' })
  assert.match((await p.cli('start', '--', 'node', 'random.mjs')).out, /changes from run to run/)
  assert.match((await p.cli('profile', '--', 'node', 'bench.mjs')).out, /unique {2}lib\.mjs:1/)
})
