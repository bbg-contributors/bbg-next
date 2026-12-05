import type { Route, RouterConfig } from './segments.ts'
import { decodeSegment, decodeSegments, normaliseBase, splitPath, toSegments } from './segments.ts'

/** Satisfied by both `URL` and `location`, so core needs neither DOM nor Node types */
interface Locationish {
  readonly pathname: string
  readonly hash: string
}

/** The route's part of the URL, then the document's fragment. `hash` mode spends the URL's own fragment on the route, so there the document's follows a second `#` */
function split(url: Locationish, config: RouterConfig): readonly [path: string, fragment: string] {
  const hash = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash
  if (config.mode === 'path') return [url.pathname, hash]

  const at = hash.indexOf('#')

  return at === -1 ? [hash, ''] : [hash.slice(0, at), hash.slice(at + 1)]
}

/** Hash hrefs are document-relative by design. `fragment` is an element id within the document */
export function serialize(route: Route, config: RouterConfig, fragment = ''): string {
  const encoded = toSegments(route).map(segment => encodeURIComponent(segment))
  const href =
    config.mode === 'hash'
      ? `#/${encoded.join('/')}`
      : `${normaliseBase(config.base)}${encoded.map(segment => `${segment}/`).join('')}`

  return fragment === '' ? href : `${href}#${encodeURIComponent(fragment)}`
}

/** `null` when outside the site or off-grammar, where callers render a 404 */
export function parse(url: Locationish, config: RouterConfig): Route | null {
  // Split before decoding: a `%2F` inside a slug would otherwise become a real separator
  const segments = splitPath(split(url, config)[0])
  if (config.mode === 'hash') return decodeSegments(segments)

  const base = splitPath(normaliseBase(config.base))
  if (base.some((segment, index) => segments[index] !== segment)) return null

  const below = segments.slice(base.length)

  // A host serves the root under its file name too
  return decodeSegments(below.length === 1 && below[0] === 'index.html' ? [] : below)
}

/** The id of the element the URL points at within the document, `''` for none */
export function parseFragment(url: Locationish, config: RouterConfig): string {
  return decodeSegment(split(url, config)[1]) ?? ''
}

/** In hash mode, moves a path below the site's root, where 404.html is shown, into the fragment. `null` when there is nothing to move */
export function resolveDeepLink(url: Locationish, config: RouterConfig): string | null {
  const root = normaliseBase(config.base)
  if (config.mode === 'path' || !url.pathname.startsWith(root)) return null

  const below = url.pathname.slice(root.length)
  if (below === '' || below === 'index.html') return null

  return `${root}#/${below.endsWith('/') ? below.slice(0, -1) : below}${url.hash}`
}
