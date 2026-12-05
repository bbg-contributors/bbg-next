import type { Vfs } from '../vfs.ts'
import type { ArticleEntry } from './schema.ts'
import * as v from 'valibot'
import { parseFrontMatter } from '../content/frontmatter/frontmatter.ts'
import { isValidSlug } from '../content/slug.ts'

export interface Diagnostic {
  readonly level: 'error' | 'warn'
  readonly file: string
  readonly message: string
}

export interface LoadedDocument<Meta> {
  readonly file: string
  readonly slug: string
  readonly meta: Meta
  readonly body: string
}

interface LoadDocumentsOptions {
  readonly extensions: readonly string[]
  readonly includeDrafts: boolean
  readonly diagnostics: Diagnostic[]
}

/** Pinned, then newest, then slug for a stable tie-break */
export function compareArticles(a: ArticleEntry, b: ArticleEntry): number {
  if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
  if (a.created !== b.created) return b.created - a.created

  return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0
}

/** Those without one last. Pages arrive in file-name order, which the stable sort keeps for ties */
export function compareNavOrder(a: number | undefined, b: number | undefined): number {
  if (a === b) return 0
  if (a === undefined) return 1
  if (b === undefined) return -1

  return a - b
}

export async function loadDocuments<
  Schema extends v.GenericSchema<unknown, { readonly slug?: string | undefined; readonly draft: boolean }>,
>(
  vfs: Vfs,
  dir: string,
  schema: Schema,
  { extensions, includeDrafts, diagnostics }: LoadDocumentsOptions,
): Promise<LoadedDocument<v.InferOutput<Schema>>[]> {
  // Sorted so the first file wins a duplicate slug whatever order the filesystem lists in
  const files = (await vfs.list(dir))
    .filter(name => !name.startsWith('.') && extensions.some(extension => name.endsWith(`.${extension}`)))
    .sort()
  const read = await Promise.allSettled(files.map(async file => parseFrontMatter(await vfs.readFile(`${dir}/${file}`))))

  const documents: LoadedDocument<v.InferOutput<Schema>>[] = []
  // One namespace across listed and hidden: a listed article must not shadow a hidden one's direct link
  const taken = new Map<string, string>()
  for (const [index, file] of files.entries()) {
    const fail = (message: string): void => void diagnostics.push({ level: 'error', file: `${dir}/${file}`, message })

    const document = read[index]!
    if (document.status === 'rejected') {
      fail((document.reason as Error).message)
      continue
    }

    const result = v.safeParse(schema, document.value.data)
    if (!result.success) {
      fail(v.summarize(result.issues))
      continue
    }

    const meta = result.output
    if (meta.draft && !includeDrafts) continue

    // Every extension is a single segment without dots
    const slug = meta.slug ?? file.slice(0, file.lastIndexOf('.'))
    if (!isValidSlug(slug)) {
      fail(`Slug ${JSON.stringify(slug)} contains characters that are unsafe in a URL segment`)
      continue
    }

    const previous = taken.get(slug)
    if (previous !== undefined) {
      fail(`Slug ${JSON.stringify(slug)} is already used by ${previous}`)
      continue
    }

    taken.set(slug, file)
    documents.push({ file, slug, meta, body: document.value.body })
  }

  return documents
}
