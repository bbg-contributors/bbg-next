import type { LegacyArticle } from '../legacy/entries.ts'
import type { DocumentContext } from './shared.ts'
import { articlesDir, encryptDocument, stringifyFrontMatter } from '@bbg-next/core'
import { parseSjcl } from '../crypto/sjcl.ts'
import { openPartialBlocks, unlockPayload } from '../crypto/unlock.ts'
import { carryOverBody, readDoc, stemOf, warnDoc } from './shared.ts'

// Written by the old editor in 2023, and opened by no version of its theme
const cryptoJs = /^\{\s*"type"\s*:\s*"AES-256"/

export async function migrateArticle(context: DocumentContext, entry: LegacyArticle, slug: string): Promise<string> {
  const path = `${articlesDir}/${entry.file}`
  const source = await readDoc(context, path)
  const stem = stemOf(entry.file)
  if (entry.title === '') warnDoc(context, path, 'Had no title, so it is titled by its file name')

  const iso = (ms: number): string => new Date(ms).toISOString()
  const front = {
    title: entry.title || stem,
    ...(slug === stem ? {} : { slug }),
    ...(entry.tags.length > 0 ? { tags: entry.tags } : {}),
    ...(entry.created === null ? {} : { created: iso(entry.created) }),
    ...(entry.updated === null || entry.updated === entry.created ? {} : { updated: iso(entry.updated) }),
    ...(entry.pinned ? { pinned: true } : {}),
    ...(entry.hidden ? { hidden: true } : {}),
    ...(entry.excerpt === '' ? {} : { excerpt: entry.excerpt }),
    ...(entry.comments ? {} : { comments: false }),
  }
  const what = `"${front.title}" (${path})`
  const draft = (message: string): string => {
    warnDoc(context, path, `${message}, so it is kept as a draft`)

    return stringifyFrontMatter({ ...front, draft: true }, source)
  }

  const payload = parseSjcl(source.trim())
  if (payload !== null) {
    const opened = await unlockPayload(context.ask, what, payload)
    if (opened === null) return draft("Still encrypted in the old editor's format, which bbg-next cannot open")

    return encryptDocument(
      stringifyFrontMatter(front, carryOverBody(context, opened.text, path, true)),
      opened.password,
    )
  }
  if (cryptoJs.test(source.trim())) return draft('Encrypted in a format no version of the old theme could open')
  // The old editor left a file open like this when it crashed mid-edit: the author still takes it for locked
  if (entry.encrypted) return draft('Marked encrypted but holds plain text; encrypt it with `bbg-next encrypt`')

  const opened = await openPartialBlocks(context.ask, source, what, path, context.diagnostics)

  return stringifyFrontMatter(front, carryOverBody(context, opened, path, true))
}
