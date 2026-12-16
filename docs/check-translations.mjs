// Checks that each Spanish translation (*.es.md) keeps the structure of its English original:
// the same headings by level, the same code blocks and the same relative links, and the
// language link at the top of both files. It does not judge the translation itself.
//
//   node docs/check-translations.mjs
import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DOCUMENTS = [
  'README.md',
  'CONTRIBUTING.md',
  'docs/PROJECT_OVERVIEW.md',
  'docs/DEPLOYMENT.md',
]

const spanishOf = (file) => file.replace(/\.md$/, '.es.md')

/** Reads the structure of a Markdown file, ignoring what is inside code blocks. */
function structureOf(markdown) {
  const headings = []
  const codeBlocks = []
  const links = []
  let insideCode = false

  for (const line of markdown.split('\n')) {
    const fence = /^\s*(```+|~~~+)\s*(\S*)/.exec(line)
    if (fence) {
      if (!insideCode) codeBlocks.push(fence[2])
      insideCode = !insideCode
      continue
    }
    if (insideCode) continue

    const heading = /^(#{1,6})\s+\S/.exec(line)
    if (heading) headings.push(heading[1].length)

    for (const match of line.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = match[1]
      // External links and anchors (which change with the language) are not compared
      if (/^(https?:|mailto:|#)/.test(target)) continue
      links.push(target.replace(/\.es\.md$/, '.md'))
    }
  }
  return { headings, codeBlocks, links: links.sort() }
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

function firstDifference(a, b) {
  const length = Math.max(a.length, b.length)
  for (let index = 0; index < length; index += 1) {
    if (a[index] !== b[index]) return index
  }
  return -1
}

const problems = []

for (const english of DOCUMENTS) {
  const spanish = spanishOf(english)
  const englishPath = join(ROOT, english)
  const spanishPath = join(ROOT, spanish)

  if (!existsSync(englishPath)) {
    problems.push(`${english} does not exist`)
    continue
  }
  if (!existsSync(spanishPath)) {
    problems.push(`${spanish} does not exist: ${english} has no translation`)
    continue
  }

  const originalText = readFileSync(englishPath, 'utf8')
  const translationText = readFileSync(spanishPath, 'utf8')
  const original = structureOf(originalText)
  const translation = structureOf(translationText)

  const top = (text) => text.split('\n').slice(0, 8).join('\n')
  if (!top(originalText).includes(`](${basename(spanish)})`)) {
    problems.push(`${english} has no link to ${basename(spanish)} in its first lines`)
  }
  if (!top(translationText).includes(`](${basename(english)})`)) {
    problems.push(`${spanish} has no link to ${basename(english)} in its first lines`)
  }

  if (!same(original.headings, translation.headings)) {
    const at = firstDifference(original.headings, translation.headings)
    problems.push(
      `${spanish}: the headings do not match ${english} ` +
        `(${translation.headings.length} against ${original.headings.length}, first difference at heading ${at + 1})`,
    )
  }
  if (!same(original.codeBlocks, translation.codeBlocks)) {
    problems.push(
      `${spanish}: the code blocks do not match ${english} ` +
        `(${translation.codeBlocks.length} against ${original.codeBlocks.length})`,
    )
  }
  if (!same(original.links, translation.links)) {
    const missing = original.links.filter((link) => !translation.links.includes(link))
    const extra = translation.links.filter((link) => !original.links.includes(link))
    problems.push(
      `${spanish}: the links do not match ${english}` +
        (missing.length ? ` (missing: ${missing.join(', ')})` : '') +
        (extra.length ? ` (extra: ${extra.join(', ')})` : ''),
    )
  }
}

if (problems.length > 0) {
  console.error('The translations are out of sync:\n')
  for (const problem of problems) console.error(`  - ${problem}`)
  console.error('\nUpdate the Spanish version in the same pull request as the English one.')
  process.exit(1)
}

console.log(`The ${DOCUMENTS.length} translations match the structure of their originals.`)
