import type { Site } from '../site/site.ts'
import type { Found, Missing, Rendered } from './mount.ts'
import type { RenderContext, Route } from '@bbg-next/core'
import type { ArticleModel, PageModel } from '@bbg-next/view'
import { articlesDir, pagesDir, serializeRoute, stripFrontMatter } from '@bbg-next/core'
import { themeElements } from '@bbg-next/view'
import { fetchText } from '../site/fetch.ts'
import { buildArchive, buildList, neighbours, tagLinks } from './models.ts'

async function renderDocument(site: Site, dir: string, file: string, route: Route): Promise<[string, RenderContext]> {
  const context = { baseUrl: `${dir}/`, href: serializeRoute(route, site.router) }
  const source = stripFrontMatter(await fetchText(`${dir}/${encodeURIComponent(file)}`))

  return [site.renderers.for(file)(source, context), context]
}

function titled(site: Site, head: string): string {
  return `${head} \u2014 ${site.manifest.site.title}`
}

function view(tag: string, model: unknown, title: string): Found {
  return { tag, model, title, comments: false, context: {} }
}

function notFound(site: Site, message: string): Missing {
  return { tag: null, message, title: titled(site, site.words.notFound), context: {} }
}

export async function renderRoute(site: Site, route: Route | null): Promise<Rendered> {
  const { words } = site
  if (route === null) return notFound(site, words.noSuchRoute)

  switch (route.type) {
    case 'home': {
      const model = buildList(site, route.page)
      if (model === null) return notFound(site, words.noSuchListPage)

      const { title } = site.manifest.site

      return view(themeElements.articleList, model, route.page === 1 ? title : `${title} \u2014 ${route.page}`)
    }
    case 'archive':
      return view(themeElements.archive, buildArchive(site, null), titled(site, words.archive))
    case 'tag': {
      const model = buildArchive(site, route.tag)
      if (model.articles.length === 0) return notFound(site, words.noSuchTag)

      return view(themeElements.archive, model, titled(site, words.tagged(route.tag)))
    }
    case 'article': {
      const found = site.bySlug.get(route.slug)
      if (found === undefined) return notFound(site, words.noSuchArticle)

      const { entry, unlisted } = found
      const [html, context] = await renderDocument(site, articlesDir, entry.file, route)
      const model: ArticleModel = {
        title: entry.title,
        tags: tagLinks(site, entry.tags),
        created: entry.created,
        updated: entry.updated,
        unlisted,
        html,
        ...neighbours(site, entry),
      }

      return { tag: themeElements.article, model, title: titled(site, entry.title), comments: entry.comments, context }
    }
    case 'page': {
      const entry = site.pageBySlug.get(route.slug)
      if (entry === undefined) return notFound(site, words.noSuchPage)

      const [html, context] = await renderDocument(site, pagesDir, entry.file, route)
      const model: PageModel = { title: entry.title, html }

      return { tag: themeElements.page, model, title: titled(site, entry.title), comments: entry.comments, context }
    }
  }
}
