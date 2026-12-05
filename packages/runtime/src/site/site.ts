import type { RendererRegistry } from '../plugins/host.ts'
import type { Wording } from './wording.ts'
import type { ArticleEntry, Manifest, PageEntry, Route, RouterConfig } from '@bbg-next/core'
import type { ShellAction, ShellModel } from '@bbg-next/view'
import { serializeRoute } from '@bbg-next/core'
import { routerOf } from './fetch.ts'
import { wordingFor } from './wording.ts'

export interface Site {
  readonly manifest: Manifest
  readonly router: RouterConfig
  /** For what is on screen: the `current` flags follow the route */
  readonly shell: (route: Route | null) => ShellModel
  readonly renderers: RendererRegistry
  /** The listed articles newest first, pinning aside: the archive's order, which an article's neighbours follow too */
  readonly timeline: readonly ArticleEntry[]
  readonly bySlug: ReadonlyMap<string, { entry: ArticleEntry; unlisted: boolean }>
  readonly pageBySlug: ReadonlyMap<string, PageEntry>
  readonly words: Wording
}

/** Split from `loadManifest` so plugins set up in between: the footer is rendered here */
export function createSite(manifest: Manifest, renderers: RendererRegistry, actions: readonly ShellAction[]): Site {
  const router = routerOf(manifest)

  const bySlug = new Map<string, { entry: ArticleEntry; unlisted: boolean }>()
  for (const entry of manifest.articles) bySlug.set(entry.slug, { entry, unlisted: false })
  for (const entry of manifest.hidden) bySlug.set(entry.slug, { entry, unlisted: true })

  const nav = manifest.pages
    .filter(page => page.showInNav)
    .map(page => ({
      slug: page.slug,
      label: page.navLabel,
      href: serializeRoute({ type: 'page', slug: page.slug }, router),
    }))

  const homeHref = serializeRoute({ type: 'home', page: 1 }, router)
  const archiveHref = serializeRoute({ type: 'archive' }, router)
  const footerHtml = manifest.site.footer === '' ? '' : renderers.markdown(manifest.site.footer, {})

  return {
    manifest,
    router,
    // `toSorted` is stable, so the manifest's own order settles a tie
    timeline: manifest.articles.toSorted((a, b) => b.created - a.created),
    bySlug,
    renderers,
    pageBySlug: new Map(manifest.pages.map(page => [page.slug, page])),
    words: wordingFor(manifest.site.lang),
    shell: route => ({
      title: manifest.site.title,
      description: manifest.site.description,
      footerHtml,
      home: { href: homeHref, current: route?.type === 'home' },
      archive: { href: archiveHref, current: route?.type === 'archive' || route?.type === 'tag' },
      links: nav.map(({ slug, label, href }) => ({
        label,
        href,
        current: route?.type === 'page' && route.slug === slug,
      })),
      actions,
    }),
  }
}
