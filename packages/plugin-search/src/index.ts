import { definePlugin, injectStyle } from '@bbg-next/plugin'
import { createElement, Search } from 'lucide'
import { createSearchDialog } from './dialog/dialog.ts'
import css from './style.css?inline'
import { wordsFor } from './words.ts'

function shortcutKey(): string {
  const nav = navigator as Navigator & { readonly userAgentData?: { readonly platform?: string } }
  const platform = nav.userAgentData?.platform ?? navigator.platform

  return ['Mac', 'macOS', 'iPhone', 'iPad', 'iPod', 'iOS'].some(part => platform.includes(part)) ? '⌘K' : 'Ctrl K'
}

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

  registerAction({ label: words.search, icon: createElement(Search).outerHTML, shortcut: shortcutKey(), run: open })
})
