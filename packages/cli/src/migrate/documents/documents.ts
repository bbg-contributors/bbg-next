import type { AskPassword } from '../../terminal/prompt.ts'
import type { LegacySite } from '../legacy/site.ts'
import type { DocumentContext } from './shared.ts'
import type { Diagnostic, Vfs } from '@bbg-next/core'
import { articlesDir, pagesDir } from '@bbg-next/core'
import { legacyIndexPath } from '../legacy/site.ts'
import { migrateArticle } from './articles.ts'
import { buildFriendsPage } from './friends.ts'
import { migratePage } from './pages.ts'
import { keepAsDrafts, slugsFor, stemOf, unlistedFiles, usableEntries, warnDoc } from './shared.ts'

export interface MigratedDocuments {
  /** Path to what goes there */
  readonly writes: ReadonlyMap<string, string>
  /** The friends page's slug, `null` without one */
  readonly friends: string | null
  /** Each old comment thread's key, as the old theme gave it to Waline or Rustaline, and the new key, for every view that took comments */
  readonly threads: readonly (readonly [string, string])[]
  /** Whether any document shows code, and any article a formula: what the old theme coloured and typeset */
  readonly seen: { readonly code: boolean; readonly formulas: boolean }
}

/** Everything but the site's settings; asks for passwords as it goes and writes nothing itself */
export async function migrateDocuments(
  vfs: Vfs,
  site: LegacySite,
  ask: AskPassword,
  diagnostics: Diagnostic[],
): Promise<MigratedDocuments> {
  const context: DocumentContext = { vfs, site, ask, diagnostics, seen: { code: false, formulas: false } }
  const writes = new Map<string, string>()
  const threads: [string, string][] = []

  const articleFiles = await vfs.list(articlesDir)
  const articles = usableEntries(context, site.articles, articlesDir, articleFiles)
  const strayArticles = unlistedFiles(articleFiles, site.articles)
  const articleSlugs = slugsFor([...articles.map(entry => entry.file), ...strayArticles], 'article')

  for (const entry of articles) {
    const slug = articleSlugs.get(entry.file) ?? stemOf(entry.file)
    writes.set(`${articlesDir}/${entry.file}`, await migrateArticle(context, entry, slug))
    if (entry.comments) threads.push([`article=${entry.file}`, `/article/${slug}/`])
  }
  await keepAsDrafts(context, articlesDir, strayArticles, writes)

  const listed = articles.filter(entry => !entry.pinned && !entry.hidden)
  const newestFirst = listed.toSorted((a, b) => (b.created ?? 0) - (a.created ?? 0))
  if (newestFirst.some((entry, index) => entry !== listed[index])) {
    warnDoc(context, legacyIndexPath, 'The articles were in an order of their own; bbg-next lists them newest first')
  }

  const pageFiles = await vfs.list(pagesDir)
  for (const entry of site.pages.filter(page => page.standalone)) {
    warnDoc(
      context,
      `${pagesDir}/${entry.file}`,
      'A page of raw HTML, which bbg-next cannot show among its pages: left as it is, still at its own address',
    )
  }
  const pages = usableEntries(
    context,
    site.pages.filter(page => !page.standalone),
    pagesDir,
    pageFiles,
  )
  const strayPages = unlistedFiles(pageFiles, site.pages)
  const pageSlugs = slugsFor([...pages.map(entry => entry.file), ...strayPages], 'page')

  for (const entry of pages) {
    const slug = pageSlugs.get(entry.file) ?? stemOf(entry.file)
    writes.set(`${pagesDir}/${entry.file}`, await migratePage(context, entry, slug, site.pages.indexOf(entry) + 1))
    if (entry.comments) threads.push([`page=${entry.file}`, `/page/${slug}/`])
  }
  await keepAsDrafts(context, pagesDir, strayPages, writes)

  const friends = buildFriendsPage(context, pageFiles, pageSlugs)
  if (friends !== null) {
    writes.set(`${pagesDir}/${friends.file}`, friends.content)
    if (site.friends.comments) threads.push(['internal=friendbook', `/page/${stemOf(friends.file)}/`])
  }

  return { writes, friends: friends === null ? null : stemOf(friends.file), threads, seen: context.seen }
}
