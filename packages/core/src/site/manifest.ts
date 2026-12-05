import type { Vfs } from '../vfs.ts'
import type { Diagnostic, LoadedDocument } from './documents.ts'
import type { ArticleEntry, Manifest, PageEntry, PluginIndexEntry, SiteSettings, ThemeIndexEntry } from './schema.ts'
import type * as v from 'valibot'
import { deriveExcerpt } from '../content/excerpt.ts'
import { ArticleMetaSchema, PageMetaSchema } from '../content/meta.ts'
import { articlesDir, manifestPath, pagesDir } from '../paths.ts'
import { compareArticles, compareNavOrder, loadDocuments } from './documents.ts'
import { writeFeeds } from './feeds.ts'
import { defaultExtensions } from './plugins.ts'
import { schemaVersion } from './schema.ts'
import { writeShell } from './shell.ts'

interface WriteSiteOptions {
  readonly site: SiteSettings
  readonly includeDrafts: boolean
  readonly theme: ThemeIndexEntry
  /** In load order. Also settles which suffixes count as content */
  readonly plugins: readonly PluginIndexEntry[]
}

interface WriteSiteResult {
  /** What was written, so a watcher can tell this write from a hand edit */
  readonly manifest: string
  readonly diagnostics: readonly Diagnostic[]
}

function toArticle(
  { file, slug, meta, body }: LoadedDocument<v.InferOutput<typeof ArticleMetaSchema>>,
  diagnostics: Diagnostic[],
): { readonly entry: ArticleEntry; readonly hidden: boolean } {
  // Not mtime: the manifest is committed, so it must be a pure function of content
  if (meta.created === undefined) {
    diagnostics.push({
      level: 'warn',
      file: `${articlesDir}/${file}`,
      message: 'No `created` in front matter; sorting it last (epoch 0)',
    })
  }

  const created = meta.created ?? 0
  const entry: ArticleEntry = {
    file,
    created,
    slug,
    title: meta.title,
    tags: meta.tags,
    updated: meta.updated ?? created,
    pinned: meta.pinned,
    excerpt: meta.excerpt ?? deriveExcerpt(body),
    comments: meta.comments,
  }

  return { entry, hidden: meta.hidden }
}

async function buildManifest(vfs: Vfs, options: WriteSiteOptions, diagnostics: Diagnostic[]): Promise<Manifest> {
  const { site, includeDrafts, theme, plugins } = options
  const extensions = [...defaultExtensions, ...plugins.flatMap(plugin => plugin.extensions)]
  const loadOptions = { extensions, includeDrafts, diagnostics }

  const articles = (await loadDocuments(vfs, articlesDir, ArticleMetaSchema, loadOptions)).map(doc =>
    toArticle(doc, diagnostics),
  )

  const pages = (await loadDocuments(vfs, pagesDir, PageMetaSchema, loadOptions))
    .toSorted((a, b) => compareNavOrder(a.meta.navOrder, b.meta.navOrder))
    .map(({ file, slug, meta }): PageEntry => ({
      file,
      slug,
      title: meta.title,
      updated: meta.updated ?? 0,
      showInNav: meta.showInNav,
      navLabel: meta.navLabel ?? meta.title,
      comments: meta.comments,
    }))

  return {
    schemaVersion,
    site,
    theme,
    plugins,
    articles: articles
      .filter(item => !item.hidden)
      .map(item => item.entry)
      .sort(compareArticles),
    hidden: articles
      .filter(item => item.hidden)
      .map(item => item.entry)
      .sort(compareArticles),
    pages,
  }
}

/** Every generated file: the manifest rebuilt from front matter, the shell and the feeds */
export async function writeSite(vfs: Vfs, options: WriteSiteOptions): Promise<WriteSiteResult> {
  const diagnostics: Diagnostic[] = []
  const manifest = await buildManifest(vfs, options, diagnostics)
  const written = `${JSON.stringify(manifest, null, 2)}\n`

  await vfs.writeFile(manifestPath, written)
  await writeShell(vfs, options.site)
  // A feed reader keeps whatever it once fetched, so a draft must never reach one
  if (!options.includeDrafts) await writeFeeds(vfs, manifest)

  return { manifest: written, diagnostics }
}
