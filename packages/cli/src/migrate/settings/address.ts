import type { LegacySite } from '../legacy/site.ts'

export interface SiteAddress {
  readonly url: string
  readonly base: string
}

/** Scheme and host, and the path the site sits below; `null` for an address that is none */
export function address(domain: string): SiteAddress | null {
  let parsed: URL
  try {
    parsed = new URL(domain)
  } catch {
    return null
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null

  const segments = parsed.pathname.split('/').filter(segment => segment !== '')
  // Asked for as the site's root, which some gave with its index.html
  if (segments.at(-1)?.includes('.') === true) segments.pop()

  return { url: parsed.origin, base: segments.length === 0 ? '/' : `/${segments.join('/')}/` }
}

export function resolveSiteAddress(legacy: LegacySite, warn: (message: string) => void): SiteAddress | null {
  const at = legacy.domain === '' ? null : address(legacy.domain)
  if (legacy.domain !== '' && at === null) {
    warn(`The site's address ${legacy.domain} is not an http(s) address, so atom.xml and sitemap.txt are left off`)
  } else if (at === null && (legacy.atom || legacy.sitemap)) {
    warn("atom.xml and sitemap.txt are left off: they need the site's address, `url` in data/site.json")
  }

  return at
}
