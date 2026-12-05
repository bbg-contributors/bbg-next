import type { LegacyPage } from '../legacy/entries.ts'
import type { DocumentContext } from './shared.ts'
import { pagesDir, stringifyFrontMatter } from '@bbg-next/core'
import { openPartialBlocks } from '../crypto/unlock.ts'
import { carryOverBody, readDoc, stemOf, warnDoc } from './shared.ts'

export async function migratePage(
  context: DocumentContext,
  entry: LegacyPage,
  slug: string,
  navOrder: number,
): Promise<string> {
  const path = `${pagesDir}/${entry.file}`
  const source = await readDoc(context, path)
  const stem = stemOf(entry.file)
  if (entry.title === '') warnDoc(context, path, 'Had no title, so it is titled by its file name')

  const title = entry.title || stem
  const front = {
    title,
    ...(slug === stem ? {} : { slug }),
    ...(entry.inNav ? {} : { showInNav: false }),
    ...(entry.navLabel === '' || entry.navLabel === title ? {} : { navLabel: entry.navLabel }),
    navOrder,
    ...(entry.comments ? {} : { comments: false }),
  }
  const opened = await openPartialBlocks(context.ask, source, `"${title}" (${path})`, path, context.diagnostics)

  return stringifyFrontMatter(front, carryOverBody(context, opened, path, false))
}
