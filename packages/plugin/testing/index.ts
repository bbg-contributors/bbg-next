import type { ArticleEntry, PageEntry, PluginApi, PluginContext, SiteSettings, ThemeInfo } from '../src/index.ts'
import { serializeRoute } from '@bbg-next/core'

type PartialArticle = Partial<ArticleEntry> & Pick<ArticleEntry, 'slug' | 'file'>

interface PluginContextOverrides {
  readonly options?: PluginContext['options']
  readonly site?: Partial<SiteSettings>
  readonly theme?: Partial<ThemeInfo>
  readonly articles?: readonly PartialArticle[]
  readonly hidden?: readonly PartialArticle[]
  readonly pages?: readonly PageEntry[]
  readonly href?: PluginContext['href']
  readonly onRendered?: PluginContext['onRendered']
  readonly onColorScheme?: PluginContext['onColorScheme']
  readonly registerRenderer?: PluginContext['registerRenderer']
  readonly registerRedirect?: PluginContext['registerRedirect']
  readonly registerAction?: PluginContext['registerAction']
  readonly require?: (name: string) => PluginApi
}

const defaultSite: SiteSettings = {
  title: 'Test site',
  description: '',
  lang: 'en',
  footer: '',
  theme: 'default-theme',
  articlesPerPage: 10,
  router: { mode: 'hash', base: '/' },
  url: '',
  atom: false,
  sitemap: false,
  plugins: [],
}

const defaultTheme: ThemeInfo = { name: 'default-theme', version: '1.0.0' }

function toArticle(entry: PartialArticle): ArticleEntry {
  return {
    title: entry.slug,
    tags: [],
    created: 0,
    updated: 0,
    pinned: false,
    excerpt: '',
    comments: true,
    ...entry,
  }
}

/** Builds a `PluginContext` for tests without requiring every field */
export function createPluginContext(overrides: PluginContextOverrides = {}): PluginContext {
  const site = { ...defaultSite, ...overrides.site }
  const requireApi =
    overrides.require ??
    ((name: string): PluginApi => {
      throw new Error(`No API registered for plugin ${JSON.stringify(name)}`)
    })

  return {
    options: overrides.options ?? {},
    site,
    theme: { ...defaultTheme, ...overrides.theme },
    articles: (overrides.articles ?? []).map(toArticle),
    hidden: (overrides.hidden ?? []).map(toArticle),
    pages: overrides.pages ?? [],
    href: overrides.href ?? (route => serializeRoute(route, site.router)),
    onRendered: overrides.onRendered ?? (() => {}),
    onColorScheme: overrides.onColorScheme ?? (() => {}),
    registerRenderer: overrides.registerRenderer ?? (() => {}),
    registerRedirect: overrides.registerRedirect ?? (() => {}),
    registerAction: overrides.registerAction ?? (() => {}),
    require: <T extends PluginApi>(name: string): T => requireApi(name) as T,
  }
}
