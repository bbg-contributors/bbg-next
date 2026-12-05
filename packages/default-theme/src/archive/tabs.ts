import type { Labels } from '@bbg-next/default-theme-shared'
import type { ArticleCard } from '@bbg-next/view'
import { group } from '@bbg-next/default-theme-shared'
import { Calendar, Tags } from 'lucide'
import { el } from '../primitives/dom.ts'
import { panel } from '../primitives/layout.ts'
import { archiveEntry, archiveHeading, colouredTag } from './entry.ts'

export function byTag(articles: readonly ArticleCard[], t: Labels): Node[] {
  const tagged = group(articles, card => card.tags.map(tag => tag.name))
  const nodes = [...tagged].flatMap(([name, cards]) => [
    archiveHeading('h2', Tags, colouredTag(name)),
    ...cards.map(card => archiveEntry(card, t)),
  ])

  const untagged = articles.filter(card => card.tags.length === 0)
  if (untagged.length > 0) {
    nodes.push(archiveHeading('h3', Tags, t.untagged), ...untagged.map(card => archiveEntry(card, t)))
  }

  return nodes
}

export function byYear(articles: readonly ArticleCard[], t: Labels): Node[] {
  const years = group(articles, card => [new Date(card.created).getFullYear()])

  return [...years].flatMap(([year, cards]) => [
    archiveHeading('h2', Calendar, String(year)),
    ...cards.map(card => archiveEntry(card, t)),
  ])
}

// Selection eases in, as the nav's mark does: snapping to it would cut off the ripple of the press that made it.
const tabClass =
  'ripple -mb-px cursor-pointer rounded-t-[.25rem] border border-transparent px-4 py-2 text-accent transition-colors duration-300 hover:text-accent-hover aria-selected:cursor-default aria-selected:border-line aria-selected:border-b-page aria-selected:bg-surface aria-selected:text-fg'

/** Bootstrap's tabs, as the original drew them, with the first open to begin with. */
export function archiveTabs(choices: readonly (readonly [label: string, content: Node[]])[]): Node[] {
  const panels = choices.map(([, content]) => {
    const box = panel(...content)
    box.setAttribute('role', 'tabpanel')

    return box
  })

  const buttons = choices.map(([label]) => {
    const button = el('button', tabClass, label)
    button.type = 'button'
    button.setAttribute('role', 'tab')

    return button
  })

  const select = (index: number): void => {
    for (const [other, button] of buttons.entries()) button.setAttribute('aria-selected', String(other === index))
    for (const [other, box] of panels.entries()) box.hidden = other !== index
  }

  for (const [index, button] of buttons.entries()) button.addEventListener('click', () => select(index))
  select(0)

  const list = el('div', 'mt-12 flex flex-wrap border-b border-line')
  list.setAttribute('role', 'tablist')
  list.append(...buttons)

  return [list, ...panels]
}
