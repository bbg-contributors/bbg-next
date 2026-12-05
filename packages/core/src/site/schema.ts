import * as v from 'valibot'

// data/site.json: authored settings, plus the index generated from front matter.

const siteUrl = /^(?:https?:\/\/[\da-z.-]+(?::\d+)?\/?)?$/i
const trailingSlash = /\/$/

export const SiteSettingsSchema = v.pipe(
  v.object({
    title: v.pipe(v.string(), v.minLength(1)),
    description: v.optional(v.string(), ''),
    /** BCP-47. Lands verbatim in `<html lang>`. */
    lang: v.optional(v.string(), 'zh-CN'),
    footer: v.optional(v.string(), ''),
    /** Options live in `data/themes/<name>.json`. */
    theme: v.optional(v.string(), 'default-theme'),
    articlesPerPage: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1)), 10),
    router: v.optional(
      v.object({
        mode: v.optional(v.picklist(['hash', 'path']), 'hash'),
        base: v.optional(v.string(), '/'),
      }),
      { mode: 'hash', base: '/' },
    ),
    /** Scheme and host, for the addresses in atom.xml and sitemap.txt. Their path is `router.base`, so a site below the root needs that set even in hash mode. */
    url: v.optional(
      v.pipe(
        v.string(),
        v.trim(),
        v.regex(
          siteUrl,
          'The url must be a scheme and host only, like https://example.com; a path goes in router.base',
        ),
        v.transform(url => url.replace(trailingSlash, '')),
      ),
      '',
    ),
    atom: v.optional(v.boolean(), false),
    sitemap: v.optional(v.boolean(), false),
    /** Load order. Options live in `data/plugins/<name>.json`. */
    plugins: v.optional(v.array(v.pipe(v.string(), v.minLength(1))), []),
    /** The site's brand colour, and nothing more: each theme builds its own palette from it, or from a default of its own. */
    seed: v.optional(
      v.pipe(v.string(), v.regex(/^#[\da-f]{6}$/i, 'The seed must be a six-digit hex colour, like #0d6efd')),
    ),
  }),
  v.check(
    site => site.url !== '' || (!site.atom && !site.sitemap),
    'atom and sitemap need url, the address the site is served at, like https://example.com',
  ),
)

export type SiteSettings = v.InferOutput<typeof SiteSettingsSchema>

const ownFiles = new Set(['index.js', 'plugin.json', 'theme.json'])
// A backslash or a drive letter would reach outside the directory on Windows.
const unportable = /[\\:]/

/** Files or directories beside the bundle, which install copies in with it: chunks it imports, fonts, pictures. Paths are relative to its directory. */
const AssetsSchema = v.optional(
  v.array(
    v.pipe(
      v.string(),
      v.transform(path => path.replace(trailingSlash, '')),
      v.check(
        path =>
          !ownFiles.has(path) &&
          !unportable.test(path) &&
          path.split('/').every(segment => segment !== '' && segment !== '.' && segment !== '..'),
        "An asset must be a path inside the bundle's own directory, other than its script and its metadata",
      ),
    ),
  ),
  [],
)

/** `bbg/plugins/<name>/plugin.json`. */
export const PluginMetaSchema = v.pipe(
  v.object({
    name: v.pipe(v.string(), v.minLength(1)),
    version: v.pipe(v.string(), v.minLength(1)),
    /** Suffixes this plugin renders, without the dot. */
    extensions: v.optional(v.array(v.pipe(v.string(), v.regex(/^[a-z0-9]+$/i))), []),
    /** name -> semver range */
    dependencies: v.optional(v.record(v.string(), v.string()), {}),
    /** Option keys the site must set. Sync refuses the plugin without them. */
    requiredOptions: v.optional(v.array(v.string()), []),
    /** False when the plugin reads no options: no config file, no fetch. */
    configurable: v.optional(v.boolean(), true),
    assets: AssetsSchema,
  }),
  v.check(
    meta => meta.configurable || meta.requiredOptions.length === 0,
    'A plugin with requiredOptions cannot also say "configurable": false',
  ),
)

export type PluginMeta = v.InferOutput<typeof PluginMetaSchema>

/** `bbg/themes/<name>/theme.json`. A theme only draws, so it declares nothing but itself and the files it brings. */
export const ThemeMetaSchema = v.object({
  name: v.pipe(v.string(), v.minLength(1)),
  version: v.pipe(v.string(), v.minLength(1)),
  assets: AssetsSchema,
})

export type ThemeMeta = v.InferOutput<typeof ThemeMetaSchema>

/** Plain types, not schemas: we generate this half ourselves from already-validated front matter. */
export interface ArticleEntry {
  readonly slug: string
  readonly file: string
  readonly title: string
  readonly tags: readonly string[]
  readonly created: number
  readonly updated: number
  readonly pinned: boolean
  readonly excerpt: string
  readonly comments: boolean
}

export interface PageEntry {
  readonly slug: string
  readonly file: string
  readonly title: string
  readonly updated: number
  readonly showInNav: boolean
  readonly navLabel: string
  readonly comments: boolean
}

export interface PluginIndexEntry {
  readonly name: string
  readonly version: string
  readonly extensions: readonly string[]
  /** Carried through so the runtime can refuse a `require` the plugin never declared. */
  readonly dependencies: Readonly<Record<string, string>>
  /** Sync found `data/plugins/<name>.json`; without one the plugin gets `{}`. */
  readonly hasConfig: boolean
}

export interface ThemeIndexEntry {
  readonly name: string
  readonly version: string
  /** Sync found a usable `data/themes/<name>.json`; without one the theme gets `{}`. */
  readonly hasConfig: boolean
}

export const schemaVersion = 1

export interface Manifest {
  readonly schemaVersion: typeof schemaVersion
  readonly site: SiteSettings
  /** Generated: the theme installed under `bbg/themes`, so plugins can tell which one they are running with. */
  readonly theme: ThemeIndexEntry
  /** Generated: what is installed under `bbg/plugins`, in load order. */
  readonly plugins: readonly PluginIndexEntry[]
  readonly articles: readonly ArticleEntry[]
  /** A separate array, not a flag, so a theme cannot enumerate these by accident. */
  readonly hidden: readonly ArticleEntry[]
  readonly pages: readonly PageEntry[]
}
