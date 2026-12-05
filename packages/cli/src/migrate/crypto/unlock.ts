import type { AskPassword } from '../../terminal/prompt.ts'
import type { SjclPayload } from './sjcl.ts'
import type { Diagnostic } from '@bbg-next/core'
import { encryptBlock } from '@bbg-next/core'
import { replaceOutsideCode } from '../markdown/prose.ts'
import { openSjcl, parseSjcl } from './sjcl.ts'

const trailingNewline = /\n$/
const partialBlock = /<partial_encrypted>([\s\S]*?)<\/partial_encrypted>/g

/** Asks until a password opens `payload`; `null` once skipped or out of input */
export async function unlockPayload(
  ask: AskPassword,
  what: string,
  payload: SjclPayload,
): Promise<{ password: string; text: string } | null> {
  let question = `Password for ${what}, empty to skip: `
  for (;;) {
    const password = await ask(question)
    if (password === null || password === '') return null

    const text = openSjcl(payload, password)
    if (text !== null) return { password, text }
    question = `Wrong password. Password for ${what}, empty to skip: `
  }
}

/** The old editor's partial blocks, each behind a password of its own, as bbg-next's; one left locked stays as it was */
export async function openPartialBlocks(
  ask: AskPassword,
  body: string,
  what: string,
  path: string,
  diagnostics: Diagnostic[],
): Promise<string> {
  let count = 0

  return replaceOutsideCode(body, partialBlock, async (block, json) => {
    count += 1
    const payload = parseSjcl(json.trim())
    const opened = payload === null ? null : await unlockPayload(ask, `block ${count} of ${what}`, payload)
    if (opened === null) {
      diagnostics.push({
        level: 'warn',
        file: path,
        message: `Encrypted block ${count} is still in the old editor's format, which bbg-next shows as text`,
      })

      return block
    }

    return (await encryptBlock(opened.text, opened.password)).replace(trailingNewline, '')
  })
}
