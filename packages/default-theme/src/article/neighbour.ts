import type { Labels } from '@bbg-next/default-theme-shared'
import type { ArticleLink } from '@bbg-next/view'
import { el, link } from '../primitives/dom.ts'

/** One side of the way on, as the original drew it: a card with its label over the neighbour's title, or word there is none. */
export function neighbourCard(
  side: ArticleLink | null,
  rel: 'prev' | 'next',
  label: (Node | string)[],
  t: Labels,
): HTMLElement {
  const card = el(
    'div',
    rel === 'next' ? 'rounded-md bg-surface p-4 text-right shadow-card' : 'rounded-md bg-surface p-4 shadow-card',
  )
  const heading = el('div', 'mb-2 text-sm font-medium text-muted')
  heading.append(...label)

  const title = el('div', 'text-xl font-medium')
  if (side === null) {
    title.textContent = t.nothing
  } else {
    const anchor = link(side.href, side.title, 'text-accent underline hover:text-accent-hover')
    anchor.rel = rel
    title.append(anchor)
  }

  card.append(heading, title)

  return card
}
