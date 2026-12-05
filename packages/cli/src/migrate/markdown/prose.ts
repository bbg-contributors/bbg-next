export const fenceOpen = /^ {0,3}(`{3,}|~{3,})/
const codeSpan = /(?<!`)(`+)(?!`)[\s\S]+?(?<!`)\1(?!`)/g
const spanMark = /\uE000(\d+)\uE001/g
const foundMark = /\uE002(\d+)\uE003/g

/** Runs `map` over everything but code, with code spans stood in for by marks it must leave alone */
export function mapProse(body: string, map: (prose: string) => string): string {
  const out: string[] = []
  let prose: string[] = []
  let close: RegExp | null = null

  const flush = (): void => {
    if (prose.length === 0) return

    const spans: string[] = []
    const masked = prose.join('\n').replace(codeSpan, span => `\uE000${spans.push(span) - 1}\uE001`)
    out.push(map(masked).replace(spanMark, (_, index: string) => spans[Number(index)] ?? ''))
    prose = []
  }

  for (const line of body.split('\n')) {
    if (close !== null) {
      out.push(line)
      if (close.test(line)) close = null
      continue
    }

    const marker = fenceOpen.exec(line)?.[1]
    if (marker === undefined) {
      prose.push(line)
      continue
    }

    flush()
    out.push(line)
    close = new RegExp(`^ {0,3}${marker[0] === '`' ? '`' : '~'}{${marker.length},}[ \\t\\r]*$`)
  }
  flush()

  return out.join('\n')
}

/** Every match of `pattern` outside code, swapped in turn for what `replace` makes of it and its first group */
export async function replaceOutsideCode(
  body: string,
  pattern: RegExp,
  replace: (match: string, group: string) => Promise<string>,
): Promise<string> {
  const found: (readonly [string, string])[] = []
  const marked = mapProse(body, prose =>
    prose.replace(pattern, (match: string, group: string) => `\uE002${found.push([match, group]) - 1}\uE003`),
  )

  const replaced: string[] = []
  for (const [match, group] of found) replaced.push(await replace(match, group))

  return marked.replace(foundMark, (_, index: string) => replaced[Number(index)] ?? '')
}

/** Everything but code, code spans left out */
export function proseOf(text: string): string {
  const runs: string[] = []
  mapProse(text, prose => {
    runs.push(prose.replace(spanMark, ''))

    return prose
  })

  return runs.join('\n')
}
