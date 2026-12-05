import type { Site } from '../site/site.ts'
import type { ArticleEntry } from '@bbg-next/core'
import type {
  ArchiveModel,
  ArticleCard,
  ArticleLink,
  ArticleListModel,
  ArticleModel,
  PageLink,
  TagLink,
} from '@bbg-next/view'
import { serializeRoute } from '@bbg-next/core'

export function tagLinks(site: Site, tags: readonly string[]): TagLink[] {
  return tags.map(name => ({ name, href: serializeRoute({ type: 'tag', tag: name }, site.router) }))
}

function articleHref(site: Site, entry: ArticleEntry): string {
  return serializeRoute({ type: 'article', slug: entry.slug }, site.router)
}

function toCard(site: Site, entry: ArticleEntry): ArticleCard {
  return {
    slug: entry.slug,
    title: entry.title,
    excerpt: entry.excerpt,
    tags: tagLinks(site, entry.tags),
    created: entry.created,
    updated: entry.updated,
    pinned: entry.pinned,
    href: articleHref(site, entry),
  }
}

/** Newest first in the timeline, so the one written before sits after it. An unlisted article has no place there and so no neighbours */
export function neighbours(site: Site, entry: ArticleEntry): Pick<ArticleModel, 'previous' | 'next'> {
  const at = site.timeline.indexOf(entry)
  const link = (index: number): ArticleLink | null => {
    const neighbour = at === -1 ? undefined : site.timeline[index]

    return neighbour === undefined ? null : { title: neighbour.title, href: articleHref(site, neighbour) }
  }

  return { previous: link(at + 1), next: link(at - 1) }
}

export function buildList(site: Site, page: number): ArticleListModel | null {
  const { articles, site: settings } = site.manifest
  const perPage = settings.articlesPerPage
  const totalPages = Math.max(1, Math.ceil(articles.length / perPage))
  if (page > totalPages) return null

  const start = (page - 1) * perPage
  const pageLinks: PageLink[] = Array.from({ length: totalPages }, (_unused, index) => {
    const n = index + 1

    return {
      page: n,
      current: n === page,
      href: serializeRoute({ type: 'home', page: n }, site.router),
    }
  })

  return {
    page,
    totalPages,
    pageLinks,
    articles: articles.slice(start, start + perPage).map(entry => toCard(site, entry)),
  }
}

export function buildArchive(site: Site, tag: string | null): ArchiveModel {
  const { timeline } = site
  const articles = tag === null ? timeline : timeline.filter(entry => entry.tags.includes(tag))

  return { tag, articles: articles.map(entry => toCard(site, entry)) }
}
