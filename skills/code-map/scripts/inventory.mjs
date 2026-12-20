#!/usr/bin/env node
// Lists a repo's code files by folder with line count and each file's header comment, so a code map can be
// written or checked without opening every file. Zero dependencies. Reads `git ls-files`, so ignored files stay out.
//   node inventory.mjs [repo]          inventory as markdown
//   node inventory.mjs [repo] --check  only problems: stale CODEMAP.md paths, files missing a header, big files
import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname, extname } from 'node:path'

const args = process.argv.slice(2)
const check = args.includes('--check')
const root = args.find(a => !a.startsWith('--')) ?? '.'
const BIG = 300
const CODE = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.vue', '.svelte', '.astro', '.py', '.go', '.rs',
  '.rb', '.php', '.swift', '.kt', '.java', '.cs', '.sql', '.sh', '.css', '.scss'])
const SKIP = /(^|\/)(node_modules|dist|build|\.next|vendor|migrations?|generated|__generated__)\//
const SKIP_FILE = /(\.d\.ts|\.min\.js|\.lock|-lock\.json|\.test\.|\.spec\.)$|\.(test|spec)\.[a-z]+$/

const files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
  .split('\n').filter(f => f && CODE.has(extname(f)) && !SKIP.test(f) && !SKIP_FILE.test(f))

// The first comment in the first lines, past shebangs, directives and blank lines. Empty when there is none.
function header(text) {
  for (const raw of text.split('\n').slice(0, 8)) {
    const l = raw.trim()
    if (!l || l.startsWith('#!') || /^['"]use (client|server|strict)['"];?$/.test(l) || l === '<script>' || l === '---') continue
    const m = l.match(/^(?:\/\/+|#|--|\/\*+|\*|<!--|"""|''')\s*(.*?)\s*(?:\*\/|-->|"""|''')?$/)
    return m && m[1] ? m[1].slice(0, 120) : ''
  }
  return ''
}

const rows = files.map(f => {
  const text = readFileSync(join(root, f), 'utf8')
  return { f, lines: text.split('\n').length, head: header(text) }
})

if (check) {
  const problems = []
  const mapPath = join(root, 'CODEMAP.md')
  if (!existsSync(mapPath)) problems.push('- no CODEMAP.md at the repo root')
  else {
    const map = readFileSync(mapPath, 'utf8')
    // A backticked token with a slash or a file extension is a path; globs and placeholders are not checked.
    const paths = new Set([...map.matchAll(/`([^`\s]+)`/g)].map(m => m[1])
      .filter(p => (p.includes('/') || /\.\w{1,6}$/.test(p)) && !/[*<>{}:]/.test(p)))
    for (const p of paths) if (!existsSync(join(root, p))) problems.push(`- CODEMAP.md names \`${p}\`, which does not exist`)
  }
  for (const r of rows) if (!r.head) problems.push(`- no header comment: ${r.f}`)
  for (const r of rows) if (r.lines > BIG) problems.push(`- ${r.lines} lines (over ${BIG}): ${r.f}`)
  console.log(problems.length ? problems.join('\n') : 'ok: map paths exist, every file has a header, none over ' + BIG + ' lines')
  process.exit(0)
}

const byDir = new Map()
for (const r of rows) {
  const d = dirname(r.f)
  if (!byDir.has(d)) byDir.set(d, [])
  byDir.get(d).push(r)
}
const out = [`# Inventory: ${files.length} code files`, '']
for (const d of [...byDir.keys()].sort()) {
  out.push(`## ${d}/`)
  for (const r of byDir.get(d)) {
    const flag = r.lines > BIG ? ' ⚠ big' : ''
    out.push(`- \`${r.f.slice(d === '.' ? 0 : d.length + 1)}\` ${r.lines}${flag}: ${r.head || '(no header)'}`)
  }
  out.push('')
}
console.log(out.join('\n'))
