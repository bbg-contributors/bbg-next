import type { Route } from '@bbg-next/core'
import { serializeRoute } from '@bbg-next/core'

/** The key of a view's comment thread: its path on a site served from the root, whichever way the site routes, so both modes agree on it */
export function threadPath(route: Route): string {
  return serializeRoute(route, { mode: 'path', base: '/' })
}

/** The view's address for a service outside the site, such as a comment service linking a notification to one comment: the route is in the path, which survives the service replacing the fragment, and 404.html shows the site there */
export function permalink(route: Route): string {
  return new URL(`.${threadPath(route)}`, document.baseURI).href
}
