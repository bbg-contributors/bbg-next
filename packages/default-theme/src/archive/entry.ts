import type { Labels } from '@bbg-next/default-theme-shared'
import type { ArticleCard } from '@bbg-next/view'
import type { IconNode } from 'lucide'
import { tagColor } from '@bbg-next/default-theme-shared'
import { FileText } from 'lucide'
import { stamps } from '../meta/meta.ts'
import { el, icon, link } from '../primitives/dom.ts'

export function colouredTag(name: string): HTMLElement {
  const tag = el('span', undefined, `#${name}`)
  tag.style.color = tagColor(name)

  return tag
}

export function archiveHeading(tag: 'h2' | 'h3', node: IconNode, title: string | Node): HTMLElement {
  const text = el(tag, `mb-2 leading-[1.2] font-medium ${tag === 'h2' ? 'fs-2' : 'fs-3'}`)
  text.append(icon(node), ' ', title)

  return text
}

export function archiveEntry(card: ArticleCard, t: Labels): HTMLElement {
  const line = el('p', 'mb-4')
  line.append(icon(FileText), ' ', link(card.href, card.title, 'text-accent underline hover:text-accent-hover'))

  const [first, second] = stamps(card, t, false)
  if (first !== undefined) {
    const [open, separator, close] = t.aside
    line.append(open, first)
    if (second !== undefined) line.append(separator, second)
    line.append(close)
  }

  return line
}
