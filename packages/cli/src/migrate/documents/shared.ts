import type { AskPassword } from '../../terminal/prompt.ts'
import type { LegacyArticle, LegacyPage } from '../legacy/entries.ts'
import type { LegacySite } from '../legacy/site.ts'
import type { Diagnostic, Vfs } from '@bbg-next/core'
import { isValidSlug, slugify, stringifyFrontMatter } from '@bbg-next/core'
import { legacyIndexPath } from '../legacy/site.ts'
import { hasCodeBlocks, hasFormulas, legacySyntax } from '../markdown/detect.ts'
import { rebaseLinks } from '../markdown/links.ts'

const extension = '.md'
const byteOrderMark = /^\uFEFF/

export interface DocumentContext {
  readonly vfs: Vfs
  readonly site: LegacySite
  readonly ask: AskPassword
  readonly diagnostics: Diagnostic[]
  readonly seen: { code: boolean; formulas: boolean }
}

export function warnDoc(context: DocumentContext, file: string, message: string): void {
  context.diagnostics.push({ level: 'warn', file, message })
}

export function stemOf(file: string): string {
  return file.slice(0, -extension.length)
}

export async function readDoc(context: DocumentContext, path: string): Promise<string> {
  return (await context.vfs.readFile(path)).replace(byteOrderMark, '')
}

/** The entries bbg-next can take over as they are; the others are reported and their files left alone */
export function usableEntries<Entry extends LegacyArticle | LegacyPage>(
  context: DocumentContext,
  entries: readonly Entry[],
  dir: string,
  present: readonly string[],
): Entry[] {
  const seen = new Set<string>()

  return entries.filter(({ file }) => {
    const problem =
      file === '' || file.includes('/') || file.includes('\\')
        ? `${JSON.stringify(file)} is not a file directly in ${dir}, which is all bbg-next reads`
        : !present.includes(file)
          ? `${dir}/${file} is missing`
          : !file.endsWith(extension)
            ? `${dir}/${file} is not a ${extension} file`
            : seen.has(file)
              ? `${dir}/${file} is listed twice`
              : null
    if (problem === null) {
      seen.add(file)

      return true
    }

    warnDoc(context, legacyIndexPath, `${problem}; its entry was dropped`)

    return false
  })
}

/** Each file's slug: its own name where that is one, else one made from it that no other file has */
export function slugsFor(files: readonly string[], fallback: string): Map<string, string> {
  const taken = new Set(files.map(stemOf).filter(isValidSlug))
  const slugs = new Map<string, string>()

  for (const file of files) {
    const stem = stemOf(file)
    if (isValidSlug(stem)) {
      slugs.set(file, stem)
      continue
    }

    const base = slugify(stem) || fallback
    let slug = base
    for (let n = 2; taken.has(slug); n += 1) slug = `${base}-${n}`
    taken.add(slug)
    slugs.set(file, slug)
  }

  return slugs
}

/** Notes what the old theme drew, reports what only it could, and points relative links where it resolved them */
export function carryOverBody(context: DocumentContext, body: string, path: string, article: boolean): string {
  if (hasCodeBlocks(body)) context.seen.code = true
  // The old theme typeset formulas in articles alone
  if (article && hasFormulas(body)) context.seen.formulas = true

  const found = legacySyntax(body)
  if (found.length > 0) warnDoc(context, path, `Shows as written in bbg-next: ${found.join(', ')}`)

  return rebaseLinks(body, context.site.imagesBesideDocument)
}

/** The `.md` files no entry names: the old theme never showed them */
export function unlistedFiles(present: readonly string[], entries: readonly (LegacyArticle | LegacyPage)[]): string[] {
  const named = new Set(entries.map(entry => entry.file))

  return present.filter(file => file.endsWith(extension) && !file.startsWith('.') && !named.has(file))
}

export async function keepAsDrafts(
  context: DocumentContext,
  dir: string,
  files: readonly string[],
  writes: Map<string, string>,
): Promise<void> {
  for (const file of files) {
    const path = `${dir}/${file}`
    writes.set(path, stringifyFrontMatter({ title: stemOf(file), draft: true }, await readDoc(context, path)))
    warnDoc(context, path, 'Was in no list of the old editor, so never shown: kept as a draft')
  }
}
