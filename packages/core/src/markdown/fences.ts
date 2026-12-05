import type { StateCore } from 'markdown-it'

// A `bbg-` custom element's name, which is all a fence's info string may hold to become one
const elementName = /^bbg-[a-z\d]+(?:-[a-z\d]+)*$/

/** Whoever defines the element draws it, reading the fence's content from `data-source`, and in `data-base` the directory the document's own relative links resolve against. Until then it shows nothing */
export function fencesToElements(state: StateCore, baseUrl: string): void {
  const { escapeHtml } = state.md.utils
  const base = baseUrl === '' ? '' : ` data-base="${escapeHtml(baseUrl)}"`

  for (const token of state.tokens) {
    const name = token.info.trim()
    if (token.type !== 'fence' || !elementName.test(name)) continue

    token.type = 'html_block'
    token.content = `<${name} data-source="${escapeHtml(token.content)}"${base}></${name}>\n`
  }
}
