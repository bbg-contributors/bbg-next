import type { StateCore, Token } from 'markdown-it'
import { slugify } from '../content/slug.ts'

function textOf(children: readonly Token[]): string {
  return children
    .filter(child => child.type === 'text' || child.type === 'code_inline')
    .map(child => child.content)
    .join('')
}

/** An empty link, so the theme alone decides what it looks like. An id a plugin already gave the heading is kept */
export function addPermalinks(state: StateCore): void {
  const taken = new Set<string>()

  for (const [index, inline] of state.tokens.entries()) {
    const heading = state.tokens[index - 1]
    if (heading?.type !== 'heading_open' || inline.children === null) continue

    const own = heading.attrGet('id')
    const base = typeof own === 'string' ? own : slugify(textOf(inline.children))
    if (base === '') continue

    let id = base
    for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`
    taken.add(id)
    heading.attrSet('id', id)

    const open = new state.Token('link_open', 'a', 1)
    open.attrs = [
      ['class', 'bbg-anchor'],
      ['href', `#${encodeURIComponent(id)}`],
      ['aria-labelledby', id],
    ]
    inline.children.unshift(open, new state.Token('link_close', 'a', -1))
  }
}
