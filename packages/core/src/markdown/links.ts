import type { Route, RouterConfig } from '../routing/segments.ts'
import type { Env, Token } from 'markdown-it'
import { parse, parseFragment } from '../routing/route.ts'

export interface RenderContext extends Env {
  /** Directory the document lives in, with a trailing slash, e.g. `data/articles/`. Relative links resolve against it */
  readonly baseUrl?: string
  /** Where the document is shown, e.g. `#/article/hello`. Fragment links resolve against it, and only a document with one gets heading permalinks */
  readonly href?: string
}

/** Where another view is, on a site routed by hash */
export type ViewHref = (route: Route, fragment: string) => string

const absoluteHref = /^(?:[a-z][a-z\d+.-]*:|[/?])/i
const hashRouting: RouterConfig = { mode: 'hash', base: '/' }

/** Stays relative, which is what makes a non-root `base` work. A fragment goes after the document's href: on its own, `<base>` would take it to the site root and hash routing would read it as a route */
function resolveHref(target: string, { baseUrl = '', href }: RenderContext, viewHref: ViewHref | undefined): string {
  // No heading's id holds a slash, so this is another view rather than a place in this one
  if (viewHref !== undefined && target.startsWith('#/')) {
    const named = { pathname: '/', hash: target }
    const route = parse(named, hashRouting)

    return route === null ? target : viewHref(route, parseFragment(named, hashRouting))
  }
  if (target.startsWith('#')) return href === undefined ? target : `${href}${target}`
  if (target === '' || absoluteHref.test(target)) return target

  return `${baseUrl}${target}`
}

export function resolveTokens(tokens: readonly Token[], context: RenderContext, viewHref: ViewHref | undefined): void {
  for (const token of tokens) {
    const attr = token.type === 'image' ? 'src' : token.type === 'link_open' ? 'href' : undefined
    if (attr !== undefined) {
      const value = token.attrGet(attr)
      if (typeof value === 'string') token.attrSet(attr, resolveHref(value, context, viewHref))
    }
    if (token.children !== null) resolveTokens(token.children, context, viewHref)
  }
}
