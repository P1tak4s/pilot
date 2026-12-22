// The person's own words in a submitted prompt, without what the app wraps around them, and the effort level they name.
import type { Effort } from '../types'

/**
 * The prompt as the person (or a Claude Project's orchestrator) wrote it: the app's <system-reminder> blocks are taken
 * out, and a Project thread's wrapper is opened. Only the checks and the judge read this; the model gets the prompt whole.
 */
export function ownWords(text: string): string {
  return projectWords(text.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '').trim())
}

/**
 * A Claude Project wraps what reaches a thread: the person's reply in a <wake>, the orchestrator's follow-up in a
 * <relay>. These are the words inside (the orchestrator's note, else what it cites). Anything else comes back as it is.
 */
function projectWords(text: string): string {
  const body = text.replace(/^(?:<project_claude_message\b[^>\n]*>\s*)?/, '')
  let found: string[] = []
  if (/^<wake [^>]*>\s*<project /.test(body)) {
    found = [...body.matchAll(/<message\b[^>]*\bfrom="human"[^>]*>([\s\S]*?)<\/message>/g)].map(m => m[1])
  } else if (/^<relay from="coordinator"[ >]/.test(body)) {
    const note = body.match(/<note>([\s\S]*?)<\/note>/)
    found = note ? [note[1]] : [...body.matchAll(/<cited\b[^>]*>([\s\S]*?)<\/cited>/g)].map(m => m[1])
  }
  const words = found.map(w => w.trim()).filter(Boolean).join('\n')
  const entity: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&amp;': '&' }
  return words ? words.replace(/&(?:lt|gt|quot|#39|amp);/g, m => entity[m]) : text
}

/** The prompt without what it only quotes: pasted blocks, code, quotation marks and "> " lines. */
function unquoted(text: string): string {
  return text
    .replace(/<pasted_content\b[^>]*>[\s\S]*?<\/pasted_content[^>]*>/g, '\n')
    .replace(/```[\s\S]*?(?:```|$)/g, '\n')
    .replace(/`[^`\n]*`|"[^"\n]*"|[“”„][^“”„\n]*[“”]|«[^»\n]*»/g, ' … ')
    .replace(/^\s*>.*$/gm, '')
}

const LEVEL_WORD = '(low|medium|high|xhigh|x-high|extra[- ]high|max|maximum)'
const NAMED_LEVEL = new RegExp(`\\b${LEVEL_WORD}\\s+effort\\b|\\beffort(?:\\s+level)?\\s*(?:[:=]|to|at|of|on)?\\s*${LEVEL_WORD}\\b|\\bxhigh\\b`, 'gi')
const LEVEL_OF: Record<string, Effort> = { low: 'low', medium: 'medium', high: 'high', xhigh: 'xhigh', 'x-high': 'xhigh', 'extra high': 'xhigh', 'extra-high': 'xhigh', max: 'max', maximum: 'max' }
const NEGATED = /(?<!\p{L})(not|no|don'?t|never|without|instead of|ne|be|nenaudok|nereikia)(?!\p{L})/iu
// A sentence that opens like this asks about a level ("why does it say xhigh"), it does not ask for one.
const ASKS_ABOUT = /^[\s\p{P}]*(why|what|how|when|which|who|is|are|does|did|kod[eė]l|k[aą]|kas|kaip|kada|kiek|kur|kuri[sao]?|ar|koks|kokia)(?!\p{L})/iu
// "xhigh" with no "effort" beside it is a request only at the start of the prompt or after one of these.
const ASKED_WITH = /(?<!\p{L})(use|with|at|on|to|in|run|set|su|naudok|naudoti|ant|[iį]jung[a-z]*)\s*$/iu

/**
 * The level a prompt asks for by name ("max effort", "effort: high", "xhigh"), or nothing. The word effort must sit
 * beside the level, so "a medium sized image" names nothing, and "don't use max effort" is a no. A level that is only
 * mentioned (in a quote, code, a pasted log, a question about it) is not a request either: the judge reads those.
 */
export function namedEffort(prompt: string): Effort | undefined {
  const text = unquoted(prompt).trim()
  for (const m of text.matchAll(NAMED_LEVEL)) {
    const before = text.slice(0, m.index)
    if (NEGATED.test(before.slice(-20))) continue
    const sentence = before.slice(Math.max(...['.', '!', '?', '\n'].map(c => before.lastIndexOf(c))) + 1)
    if (ASKS_ABOUT.test(sentence + m[0])) continue
    // A line of "key: value" pairs is a log or a config, not a request.
    const line = before.slice(before.lastIndexOf('\n') + 1) + text.slice(m.index).split('\n')[0]
    if (before && (line.match(/[\w"]+\s*[:=](?!\/)/g) ?? []).length > 1) continue
    if (/^xhigh$/i.test(m[0]) && before.trim() && !ASKED_WITH.test(before)) continue
    return LEVEL_OF[(m[1] ?? m[2] ?? 'xhigh').toLowerCase().replace(/\s+/, ' ')]
  }
  return undefined
}
