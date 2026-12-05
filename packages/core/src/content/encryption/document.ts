import createMarkdownIt from 'markdown-it'
import { splitFrontMatter } from '../frontmatter/split.ts'
import { decrypt, encryptBlock, encryptedElement } from './cipher.ts'

const linePrefix = /^[\s>]*/
const trailingNewline = /\n$/

/** The front matter exactly as written, then the body */
function split(source: string): readonly [head: string, body: string] {
  const { body } = splitFrontMatter(source)

  return [source.slice(0, source.length - body.length), body]
}

/** By the parser's lines, so a block shown inside a code sample is no block */
function blocks(body: string): readonly { readonly span: readonly [number, number]; readonly payload: string }[] {
  return createMarkdownIt()
    .parse(body, {})
    .flatMap(token =>
      token.type === 'fence' && token.info.trim() === encryptedElement && token.map !== null
        ? [{ span: [token.map[0], token.map[1]] as const, payload: token.content }]
        : [],
    )
}

/** The body goes into one block behind `password`, or the whole document when it has no front matter, which is how to make a block to paste elsewhere */
export async function encryptDocument(source: string, password: string): Promise<string> {
  const [head, body] = split(source)
  if (blocks(body).length > 0) throw new Error('This already holds an encrypted block; decrypt it first')

  return `${head}${await encryptBlock(body, password)}`
}

/** Opens every block in place, each indented or quoted the way its fence was. `null` if any refuses `password` */
export async function decryptDocument(source: string, password: string): Promise<string | null> {
  const [head, body] = split(source)
  const found = blocks(body)
  if (found.length === 0) throw new Error('This holds no encrypted block')

  const lines = body.split('\n')
  // Last first, so the line numbers of those before stay true
  for (const { span, payload } of found.toReversed()) {
    const plaintext = await decrypt(payload, password)
    if (plaintext === null) return null

    const [start, end] = span
    const prefix = linePrefix.exec(lines[start] ?? '')?.[0] ?? ''
    const opened = plaintext
      .replace(trailingNewline, '')
      .split('\n')
      .map(line => `${prefix}${line}`)
    lines.splice(start, end - start, ...opened)
  }

  return `${head}${lines.join('\n')}`
}
