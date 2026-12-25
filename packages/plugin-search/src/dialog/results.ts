import type { PageText } from '../query/page.ts'
import type { Query } from '../query/query.ts'
import type { ArticleEntry, Route } from '@bbg-next/plugin'
import type { IconNode } from 'lucide'
import { CornerDownLeft, FileText, TextSearch } from 'lucide'
import { reveal } from '../query/page.ts'
import { around, holds, mark } from '../query/query.ts'
import { element, icon } from './dom.ts'

/** `text` with the words of `query` marked, or plain when there is no query */
function marked(tag: 'span' | 'strong', className: string, text: string, query: Query | null): HTMLElement {
  const node = element(tag, className)
  if (query === null) node.textContent = text
  else node.append(...mark(text, query))

  return node
}

function option<T extends HTMLElement>(node: T, kind: IconNode, ...content: Node[]): T {
  node.toggleAttribute('data-fluid-item', true)
  node.setAttribute('role', 'option')
  node.setAttribute('aria-selected', 'false')

  const body = element('span', 'bbg-search-body')
  body.append(...content)
  node.append(icon(kind, 'bbg-search-icon'), body, icon(CornerDownLeft, 'bbg-search-enter'))

  return node
}

export function section(heading: string, content: Node): HTMLElement {
  // The group's own label already names it to assistive tech
  const title = element('h3', 'bbg-search-heading')
  title.textContent = heading
  title.setAttribute('aria-hidden', 'true')

  const node = element('section')
  node.setAttribute('role', 'group')
  node.setAttribute('aria-label', heading)
  node.append(title, content)

  return node
}

export function pageHit({ nodes, text }: PageText, query: Query, onSelect: () => void): HTMLButtonElement | null {
  const hit = holds(query, text) ? query.any.exec(text) : null
  if (hit === null) return null

  const button = option(
    element('button', 'bbg-search-here'),
    TextSearch,
    marked('span', 'bbg-search-snippet', around(text, hit.index), query),
  )
  button.type = 'button'
  button.addEventListener('click', () => {
    onSelect()
    reveal(nodes, hit.index, hit.index + hit[0].length)
  })

  return button
}

function articleOption(entry: ArticleEntry, query: Query | null, href: (route: Route) => string): HTMLLIElement {
  const content: Node[] = [marked('strong', 'bbg-search-name', entry.title, query)]
  if (entry.excerpt !== '') content.push(marked('span', 'bbg-search-excerpt', entry.excerpt, query))
  if (entry.tags.length > 0) {
    const tags = element('span', 'bbg-search-tags')
    tags.append(...entry.tags.map(tag => marked('span', 'bbg-search-tag', `#${tag}`, query)))
    content.push(tags)
  }

  const link = option(element('a'), FileText, ...content)
  link.href = href({ type: 'article', slug: entry.slug })

  const node = element('li')
  node.setAttribute('role', 'none')
  node.append(link)

  return node
}

export function articleList(
  entries: readonly ArticleEntry[],
  query: Query | null,
  href: (route: Route) => string,
): HTMLUListElement {
  const list = element('ul', 'bbg-search-list')
  list.setAttribute('role', 'none')
  list.append(...entries.map(entry => articleOption(entry, query, href)))

  return list
}
