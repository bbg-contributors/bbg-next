import type { Labels } from '@bbg-next/default-theme-shared'
import type { ArticleCard, PageLink } from '@bbg-next/view'
import { Pin } from 'lucide'
import { metaRow } from '../meta/meta.ts'
import { el, icon, link } from '../primitives/dom.ts'

function title(entry: ArticleCard): HTMLElement {
  const heading = el('h2', 'bbg-card-title mb-2 fs-2 leading-[1.2] font-medium')
  heading.append(
    link(
      entry.href,
      entry.title,
      'relative text-accent before:absolute before:inset-x-0 before:bottom-0 before:h-0.5 before:scale-x-0 before:bg-accent before:transition-transform before:duration-300 hover:text-accent-hover hover:before:scale-x-100',
    ),
  )

  return heading
}

export function articleCard(entry: ArticleCard, t: Labels): HTMLElement {
  const item = el('article', 'bbg-card my-7.5 rounded-md bg-surface p-5 shadow-card')

  // Set apart the way the original set pinned articles apart: a label and the title, nothing else.
  if (entry.pinned) {
    const pin = el('div', 'text-muted')
    pin.append(icon(Pin), ` ${t.pinned}`)
    item.append(pin, title(entry))
  } else {
    item.append(title(entry), metaRow(entry, t))
    if (entry.excerpt !== '') item.append(el('p', 'mt-6 mb-4', entry.excerpt))
  }

  return item
}

export function pageLink(page: PageLink): HTMLAnchorElement {
  return link(
    page.href,
    String(page.page),
    'ripple rounded-[.2rem] border border-transparent px-2 py-1 text-sm text-accent underline transition-colors hover:text-accent-hover aria-[current=page]:border-control aria-[current=page]:bg-control aria-[current=page]:text-on-control aria-[current=page]:no-underline',
  )
}
