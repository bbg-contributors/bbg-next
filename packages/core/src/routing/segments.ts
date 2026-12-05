// One segment grammar for both modes: [] | ['list', n] | ['article', slug] | ['page', slug] | ['archive'] | ['tag', name]. `list` is separate from `page` because `#/page/2` collides with a page slugged `2`

export type Route =
  | { readonly type: 'home'; readonly page: number }
  | { readonly type: 'article'; readonly slug: string }
  | { readonly type: 'page'; readonly slug: string }
  | { readonly type: 'archive' }
  | { readonly type: 'tag'; readonly tag: string }

export interface RouterConfig {
  readonly mode: 'hash' | 'path'
  /** Path prefix the site is served under, encoded as in a URL. `hash` mode needs it only below that, where a host shows 404.html */
  readonly base: string
}

const pageNumber = /^[1-9]\d*$/

export function splitPath(path: string): string[] {
  return path.split('/').filter(segment => segment !== '')
}

/** To the `/…/` shape the rest of routing assumes */
export function normaliseBase(base: string): string {
  const segments = splitPath(base.trim())

  return segments.length === 0 ? '/' : `/${segments.join('/')}/`
}

export function toSegments(route: Route): string[] {
  switch (route.type) {
    case 'home':
      return route.page <= 1 ? [] : ['list', String(route.page)]
    case 'article':
      return ['article', route.slug]
    case 'page':
      return ['page', route.slug]
    case 'archive':
      return ['archive']
    case 'tag':
      return ['tag', route.tag]
  }
}

function fromSegments(segments: readonly string[]): Route | null {
  const [head, tail, ...rest] = segments
  if (head === undefined) return { type: 'home', page: 1 }
  if (tail === undefined) return head === 'archive' ? { type: 'archive' } : null
  if (rest.length > 0) return null

  switch (head) {
    case 'list':
      return pageNumber.test(tail) ? { type: 'home', page: Number(tail) } : null
    case 'article':
      return { type: 'article', slug: tail }
    case 'page':
      return { type: 'page', slug: tail }
    case 'tag':
      return { type: 'tag', tag: tail }
    default:
      return null
  }
}

export function decodeSegment(segment: string): string | null {
  try {
    return decodeURIComponent(segment)
  } catch {
    return null
  }
}

export function decodeSegments(segments: readonly string[]): Route | null {
  const decoded = segments.map(decodeSegment)

  return decoded.every(segment => segment !== null) ? fromSegments(decoded) : null
}
