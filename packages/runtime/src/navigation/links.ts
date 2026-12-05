import type { Route, RouterConfig } from '@bbg-next/core'
import { parseFragment, parseRoute, resolveDeepLink, serializeRoute } from '@bbg-next/core'

export interface LocatedRoute {
  readonly route: Route | null
  readonly fragment: string
}

export function locateUrl(url: URL, router: RouterConfig): LocatedRoute {
  return {
    route: parseRoute(url, router),
    fragment: parseFragment(url, router),
  }
}

/** Normalises legacy plugin-claimed URLs and 404.html deep links before landing route resolution */
export function normaliseInitialAddress(router: RouterConfig, redirect: (url: URL) => Route | null): LocatedRoute {
  // Opened at an address a plugin knows, such as another generator's: move to the route's own. Repeated slashes go too, as the old editor's feeds wrote `//index.html`
  const claimed = redirect(new URL(location.href))
  if (claimed !== null) {
    const own = new URL(serializeRoute(claimed, router), document.baseURI)
    own.search = ''
    own.pathname = own.pathname.replaceAll(/\/{2,}/g, '/')
    history.replaceState(null, '', own)
  }

  // Opened below the root through 404.html, as a comment notification links to a comment: move the route where hash mode keeps it
  const deepLink = resolveDeepLink(location, router)
  if (deepLink !== null) history.replaceState(null, '', deepLink)

  return locateUrl(new URL(location.href), router)
}

/** Where a same-origin link leads within the site, `null` for one the browser should open itself */
export function resolveDestination(
  url: URL,
  router: RouterConfig,
  redirect: (url: URL) => Route | null,
): { readonly route: Route; readonly fragment: string } | null {
  const redirected = redirect(url)
  if (redirected !== null) return { route: redirected, fragment: '' }

  // The router's own links carry no query of their own, and in hash mode the route in the fragment: anything else, an attachment say, is not a view
  if (url.search !== '' && url.search !== location.search) return null
  if (router.mode === 'hash' && url.hash === '') return null

  const { route, fragment } = locateUrl(url, router)

  return route === null ? null : { route, fragment }
}

/** Finds a same-origin anchor click the router should handle instead of the browser */
export function findInterceptedLink(event: MouseEvent): URL | null {
  if (event.defaultPrevented || event.button !== 0) return null
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null

  // composedPath, not target: a click inside a shadow root is retargeted to the host
  const anchor = event.composedPath().find((node): node is HTMLAnchorElement => node instanceof HTMLAnchorElement)
  if (anchor === undefined) return null
  if (anchor.target !== '' && anchor.target !== '_self') return null
  if (anchor.hasAttribute('download')) return null

  const url = new URL(anchor.href, document.baseURI)

  return url.origin === location.origin ? url : null
}
