import type { RenderContext, ViewHref } from './links.ts'
import type { MarkdownIt } from 'markdown-it'
import { tasklist } from '@mdit/plugin-tasklist'
import createMarkdownIt from 'markdown-it'
import { fencesToElements } from './fences.ts'
import { resolveTokens } from './links.ts'
import { addPermalinks } from './permalinks.ts'

/** One instance per site, not a module singleton, so plugins can `use()` it before the first render. A hash-routed site names another view as its address bar shows it, `#/article/x`, and `viewHref` writes out where that is; without one, as on a site routed by path, `#/article/x` is a place in the document like any other fragment */
export function createMarkdown(viewHref?: ViewHref): MarkdownIt {
  // html: false is load-bearing, since no raw HTML means no sanitiser to ship
  const md = createMarkdownIt({ html: false, linkify: true }).use(tasklist, {
    label: false,
    containerClass: 'bbg-task-list',
    itemClass: 'bbg-task',
    checkboxClass: 'bbg-task-checkbox',
  })

  // A core rule, not a renderer rule: a plugin replacing `renderer.rules.image` would drop it. Permalinks go first, so their hrefs get resolved too
  md.core.ruler.push('bbg', state => {
    const context = state.env as RenderContext
    if (context.href !== undefined) addPermalinks(state)
    resolveTokens(state.tokens, context, viewHref)
    fencesToElements(state, context.baseUrl ?? '')
  })

  return md
}
