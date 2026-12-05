import type { AskPassword } from '../terminal/prompt.ts'
import type { Diagnostic, SiteSettings, Vfs } from '@bbg-next/core'
import { migrateDocuments } from './documents/documents.ts'
import { legacyIndexPath, readLegacySite } from './legacy/site.ts'
import { migrateLive2d } from './live2d.ts'
import { migrateSettings } from './settings/settings.ts'

interface MigrateResult {
  readonly site: SiteSettings
  readonly diagnostics: readonly Diagnostic[]
}

/** Turns the old editor's site into a bbg-next one in place, leaving the generated files to sync. Everything is worked out, and every password asked, before the first write */
export async function migrateSite(vfs: Vfs, ask: AskPassword): Promise<MigrateResult> {
  const legacy = await readLegacySite(vfs)
  const diagnostics: Diagnostic[] = []
  const documents = await migrateDocuments(vfs, legacy, ask, diagnostics)
  const live2d = await migrateLive2d(vfs, legacy, diagnostics)
  const { site, writes } = migrateSettings(legacy, documents, diagnostics)

  for (const [path, content] of [...documents.writes, ...live2d, ...writes]) await vfs.writeFile(path, content)
  await vfs.remove(legacyIndexPath)

  return { site, diagnostics }
}
