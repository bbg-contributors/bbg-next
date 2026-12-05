import type { MigratedDocuments } from '../documents/documents.ts'
import type { LegacySite } from '../legacy/site.ts'
import type { MigrationState } from './comments.ts'
import type { Diagnostic, SiteSettings } from '@bbg-next/core'
import { parseSiteSettings, pluginConfigPath } from '@bbg-next/core'
import { defaultTheme } from '../../assets/catalog.ts'
import { json } from '../legacy/json.ts'
import { legacyIndexPath } from '../legacy/site.ts'
import { legacySyntax } from '../markdown/detect.ts'
import { resolveSiteAddress } from './address.ts'
import { migrateComments } from './comments.ts'
import { migrateTheme } from './theme.ts'

export interface MigratedSettings {
  readonly site: SiteSettings
  /** Plugin and theme configs, by path */
  readonly writes: ReadonlyMap<string, string>
}

function warnLegacySyntax(what: string, text: string, warn: MigrationState['warn']): void {
  const found = legacySyntax(text)
  if (found.length > 0) warn(`${what} shows as written in bbg-next: ${found.join(', ')}`)
}

function warnUnsupportedSettings(legacy: LegacySite, warn: MigrationState['warn']): void {
  if (legacy.menuLinks.length > 0) {
    warn(
      `The menu's links elsewhere (${legacy.menuLinks.join(', ')}) are not carried over: bbg-next's nav lists only the site's own pages`,
    )
  }
  if (legacy.customCode) warn('Custom CSS and JS are not carried over')
  if (legacy.customText) warn('Custom interface text is not carried over')
  if (legacy.licence) warn('The licence notice under each article is not carried over; put it in the footer to keep it')
  warnLegacySyntax('The footer', legacy.footer, warn)
}

/** The site's settings and the configs of what it now runs on, with a warning for all that has no counterpart */
export function migrateSettings(
  legacy: LegacySite,
  documents: MigratedDocuments,
  diagnostics: Diagnostic[],
): MigratedSettings {
  const warn: MigrationState['warn'] = message =>
    void diagnostics.push({ level: 'warn', file: legacyIndexPath, message })
  const writes = new Map<string, string>()
  // The old theme always had its search
  const plugins = ['legacy-routes', 'search']
  const state: MigrationState = { plugins, writes, warn }

  if (documents.friends !== null) {
    plugins.push('friends')
    writes.set(pluginConfigPath('legacy-routes'), json({ friends: documents.friends }))
  }

  const { announcement } = legacy
  if (announcement.enabled && announcement.text !== '') {
    plugins.push('announcement')
    const routes = announcement.homeOnly ? ['home'] : ['home', 'article', 'page']
    writes.set(pluginConfigPath('announcement'), json({ text: announcement.text, routes }))
    warnLegacySyntax('The announcement', announcement.text, warn)
  }

  if (legacy.imageViewer) plugins.push('image-viewer')
  if (documents.seen.code) plugins.push('highlight')
  if (documents.seen.formulas) plugins.push('math')

  migrateComments(state, legacy.comments, documents.threads)
  const seed = migrateTheme(state, legacy.theme)
  warnUnsupportedSettings(legacy, warn)
  const at = resolveSiteAddress(legacy, warn)

  const site = parseSiteSettings({
    title: legacy.title || 'A new blog',
    description: legacy.description,
    lang: legacy.lang,
    footer: legacy.footer,
    theme: defaultTheme,
    articlesPerPage: legacy.articlesPerPage,
    router: { mode: 'hash', base: at?.base ?? '/' },
    url: at?.url ?? '',
    atom: at !== null && legacy.atom,
    sitemap: at !== null && legacy.sitemap,
    plugins,
    seed,
  })

  return { site, writes }
}
