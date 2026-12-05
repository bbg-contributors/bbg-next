import type { Query } from './query.ts'
import type { SearchWords } from './words.ts'
import type { ArticleEntry, Route } from '@bbg-next/plugin'
import { createElement, X } from 'lucide'
import { documentText, reveal } from './page.ts'
import { around, holds, mark, parseQuery } from './query.ts'

interface SearchDialogOptions {
  readonly words: SearchWords
  readonly articles: readonly ArticleEntry[]
  readonly href: (route: Route) => string
}

interface SearchDialog {
  readonly open: () => void
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className !== undefined) node.className = className

  return node
}

function marked(tag: 'span' | 'strong', className: string, text: string, query: Query): HTMLElement {
  const node = element(tag, className)
  node.append(...mark(text, query))

  return node
}

function section(heading: string, content: Node): HTMLElement {
  const title = element('h3', 'bbg-search-heading')
  title.textContent = heading

  const node = element('section')
  node.append(title, content)

  return node
}

function pageHit(query: Query, onSelect: () => void): HTMLButtonElement | null {
  const nodes = documentText()
  const text = nodes.map(node => node.data).join('')
  const hit = holds(query, text) ? query.any.exec(text) : null
  if (hit === null) return null

  const button = element('button', 'bbg-button bbg-search-here')
  button.type = 'button'
  button.append(...mark(around(text, hit.index), query))
  button.addEventListener('click', () => {
    onSelect()
    reveal(nodes, hit.index, hit.index + hit[0].length)
  })

  return button
}

function articleResult(entry: ArticleEntry, query: Query, href: (route: Route) => string): HTMLLIElement {
  const link = element('a')
  link.href = href({ type: 'article', slug: entry.slug })
  link.append(marked('strong', 'bbg-search-name', entry.title, query))
  if (entry.excerpt !== '') link.append(marked('span', 'bbg-search-excerpt', entry.excerpt, query))
  if (entry.tags.length > 0) {
    link.append(marked('span', 'bbg-search-tags', entry.tags.map(tag => `#${tag}`).join(' '), query))
  }

  const node = element('li')
  node.append(link)

  return node
}

export function createSearchDialog({ words, articles, href }: SearchDialogOptions): SearchDialog {
  const dialog = element('dialog', 'bbg-search')
  dialog.setAttribute('aria-label', words.search)

  const title = element('h2', 'bbg-search-title')
  title.textContent = words.search

  const close = element('button', 'bbg-button bbg-search-close')
  close.type = 'button'
  close.title = words.close
  close.setAttribute('aria-label', words.close)
  close.append(createElement(X, { 'aria-hidden': 'true' }))
  close.addEventListener('click', () => dialog.close())

  const head = element('div', 'bbg-search-head')
  head.append(title, close)

  const input = element('input', 'bbg-search-input')
  input.type = 'search'
  input.placeholder = words.keyword
  input.autofocus = true
  input.autocomplete = 'off'
  input.spellcheck = false
  input.setAttribute('autocapitalize', 'off')
  input.setAttribute('aria-label', words.keyword)

  const results = element('div', 'bbg-search-results')
  const nothing = element('p', 'bbg-search-nothing')
  nothing.textContent = words.nothing

  dialog.append(head, input, results)

  function draw(): void {
    const query = parseQuery(input.value)
    if (query === null) {
      results.replaceChildren()

      return
    }

    const shown: Node[] = []
    const here = pageHit(query, () => dialog.close())
    if (here !== null) shown.push(section(words.here, here))

    const found = articles.filter(entry => holds(query, [entry.title, entry.excerpt, ...entry.tags].join('\n')))
    if (found.length > 0) {
      const list = element('ul', 'bbg-search-list')
      list.append(...found.map(entry => articleResult(entry, query, href)))
      shown.push(section(words.results, list))
    }

    results.replaceChildren(...(shown.length > 0 ? shown : [nothing]))
  }

  function open(): void {
    if (!dialog.isConnected) document.body.append(dialog)
    if (!dialog.open) dialog.showModal()
    input.select()
    draw()
  }

  input.addEventListener('input', draw)
  // On the click itself: following a link to the view already on screen only scrolls there and renders nothing that could close it
  dialog.addEventListener('click', event => {
    if (event.target === dialog || (event.target instanceof Element && event.target.closest('a') !== null)) {
      dialog.close()
    }
  })

  return { open }
}
