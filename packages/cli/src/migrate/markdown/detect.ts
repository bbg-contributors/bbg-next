import { fenceOpen, proseOf } from './prose.ts'

const hint = /<(?:info|warning|success|danger)-hint\b/i
const ref = /<ref\b/i
// As the math plugin reads them: a `$` hard against the formula at either end, and no digit after the last, so a price is none
const formula = /\$\$[\s\S]+?\$\$|\$[^\s$](?:[^$\n]*[^\s$])?\$(?!\d)/
const tag = /<\/?([a-z][\w-]*)(?=[\s/>])[^>]*>/gi
const htmlComment = /<!--[\s\S]*?-->/
// Their own warnings say what became of them
const accounted = /-hint$|^ref$|^partial_encrypted$/

/** What in `text` was written for the old theme and shows as written in bbg-next */
export function legacySyntax(text: string): readonly string[] {
  const prose = proseOf(text)
  const tags = new Set(
    [...prose.matchAll(tag)].map(match => (match[1] ?? '').toLowerCase()).filter(name => !accounted.test(name)),
  )
  if (htmlComment.test(prose)) tags.add('!--')

  return [
    ...(hint.test(prose) ? ['hint boxes'] : []),
    ...(ref.test(prose) ? ['<ref>'] : []),
    ...(tags.size > 0 ? [`HTML (${[...tags].map(name => `<${name}>`).join(', ')})`] : []),
  ]
}

export function hasFormulas(text: string): boolean {
  return formula.test(proseOf(text))
}

export function hasCodeBlocks(text: string): boolean {
  return text.split('\n').some(line => fenceOpen.test(line))
}
