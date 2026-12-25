import type { PageText } from '../query/page.ts'
import type { Query } from '../query/query.ts'
import type { SearchWords } from '../words.ts'
import type { ListNavigation } from './navigation.ts'
import type { ArticleEntry, Route } from '@bbg-next/plugin'
import { CircleX, Search, X } from 'lucide'
import { documentText } from '../query/page.ts'
import { holds, parseQuery } from '../query/query.ts'
import { closeDialog, wireDismiss } from './dismiss.ts'
import { element, icon, keycap } from './dom.ts'
import { listNavigation } from './navigation.ts'
import { articleList, pageHit, section } from './results.ts'

const recentCount = 6
const resultLimit = 50

interface SearchDialogOptions {
  readonly words: SearchWords
  readonly articles: readonly ArticleEntry[]
  readonly href: (route: Route) => string
}

interface SearchDialog {
  readonly open: () => void
}

function hint(label: string, ...keys: string[]): HTMLElement {
  const node = element('span')
  node.append(...keys.map(keycap), label)

  return node
}

export function createSearchDialog({ words, articles, href }: SearchDialogOptions): SearchDialog {
  const dialog = element('dialog', 'bbg-search')
  dialog.setAttribute('closedby', 'any')
  dialog.setAttribute('aria-label', words.search)

  const input = element('input', 'bbg-search-input')
  input.type = 'search'
  input.placeholder = words.search
  input.autofocus = true
  input.autocomplete = 'off'
  input.spellcheck = false
  input.enterKeyHint = 'go'
  input.setAttribute('autocapitalize', 'none')
  input.setAttribute('autocorrect', 'off')
  input.setAttribute('role', 'combobox')
  input.setAttribute('aria-autocomplete', 'list')
  input.setAttribute('aria-controls', 'bbg-search-results')
  input.setAttribute('aria-label', words.search)

  const clear = element('button', 'bbg-search-clear')
  clear.type = 'button'
  clear.hidden = true
  clear.setAttribute('aria-label', words.clear)
  clear.append(icon(CircleX))

  const close = element('button', 'bbg-search-close')
  close.type = 'button'
  close.setAttribute('aria-label', words.close)
  close.append(keycap('Esc'), icon(X))

  const bar = element('search', 'bbg-search-bar')
  bar.append(icon(Search, 'bbg-search-glass'), input, clear, close)

  const highlight = element('div', 'bbg-search-highlight')
  highlight.setAttribute('aria-hidden', 'true')

  const results = element('div', 'bbg-search-results')
  results.id = 'bbg-search-results'
  results.hidden = true
  results.setAttribute('role', 'listbox')
  results.setAttribute('aria-label', words.results)

  const nothing = element('p', 'bbg-search-nothing')
  nothing.setAttribute('role', 'status')

  const foot = element('footer', 'bbg-search-foot')
  foot.append(hint(words.select, '↑', '↓'), hint(words.open, '↵'))

  dialog.append(bar, results, nothing, foot)
  wireDismiss(dialog)

  let navigation: ListNavigation | undefined
  // The page stays put behind the modal, so it is read once per opening rather than per keystroke
  let page: PageText = { nodes: [], text: '' }
  const searchable = articles.map(entry => ({ entry, text: [entry.title, entry.excerpt, ...entry.tags].join('\n') }))

  function recent(): Node[] {
    return articles.length > 0 ? [section(words.recent, articleList(articles.slice(0, recentCount), null, href))] : []
  }

  function found(query: Query): Node[] {
    const shown: Node[] = []
    const here = pageHit(page, query, () => closeDialog(dialog))
    if (here !== null) shown.push(section(words.here, here))

    const entries: ArticleEntry[] = []
    for (const { entry, text } of searchable) {
      if (!holds(query, text)) continue
      entries.push(entry)
      if (entries.length === resultLimit) break
    }
    if (entries.length > 0) shown.push(section(words.results, articleList(entries, query, href)))

    return shown
  }

  function draw(): void {
    const query = parseQuery(input.value)
    const shown = query === null ? recent() : found(query)
    // The highlight lives among the results, so their being empty is told by `hidden` rather than `:empty`
    results.replaceChildren(highlight, ...shown)
    results.hidden = shown.length === 0
    nothing.textContent = query !== null && shown.length === 0 ? words.nothing : ''
    clear.hidden = input.value === ''
    input.setAttribute('aria-expanded', String(!results.hidden))
    navigation?.reset()
  }

  function open(): void {
    if (!dialog.isConnected) document.body.append(dialog)
    if (!dialog.open) dialog.showModal()
    // Calls off a close still waiting on its exit transition
    dialog.removeAttribute('data-closing')
    navigation ??= listNavigation(input, results, highlight)
    page = documentText()
    input.select()
    draw()
  }

  input.addEventListener('input', draw)
  clear.addEventListener('click', () => {
    input.value = ''
    draw()
    input.focus()
  })
  close.addEventListener('click', () => closeDialog(dialog))
  // On the click itself: following a link to the view already on screen only scrolls there and renders nothing that could close it
  dialog.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('a') !== null) closeDialog(dialog)
  })
  // Observers and listeners run only while it is open; reopened before `close` arrives, it keeps them
  dialog.addEventListener('close', () => {
    if (dialog.open) return

    navigation?.destroy()
    navigation = undefined
  })

  return { open }
}
