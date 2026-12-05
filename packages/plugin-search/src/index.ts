import { definePlugin, injectStyle } from '@bbg-next/plugin'
import { createElement, Search } from 'lucide'
import { createSearchDialog } from './dialog.ts'
import css from './style.css?inline'
import { wordsFor } from './words.ts'

export const setup = definePlugin(({ site, articles, href, registerAction }) => {
  injectStyle('bbg-plugin-search', css)
  const words = wordsFor(site.lang)
  const { open } = createSearchDialog({ words, articles, href })

  document.addEventListener('keydown', event => {
    const shortcut =
      (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k'
    if (event.defaultPrevented || !shortcut) return

    event.preventDefault()
    open()
  })

  registerAction({ label: words.search, icon: createElement(Search).outerHTML, run: open })
})
