import { beforeAll, describe, expect, it } from 'vitest'
import { decrypt } from '../../src/content/encryption/cipher.ts'
import { decryptDocument, encryptDocument } from '../../src/content/encryption/document.ts'
import { deriveExcerpt } from '../../src/content/excerpt.ts'
import { stripFrontMatter } from '../../src/content/frontmatter/split.ts'

// Every derivation is a deliberate 600k rounds of PBKDF2, so the tests share what they can.

describe('payloads', () => {
  // `# 标题\n\nSecret *text*.\n` behind `hunter2`, as this version writes them.
  const payload =
    'v1.600000.c22b9d861063f28a37b565527369e055.7caa197f39c0b6c60ee7c0b4.6107a85400b4f6a876513dca27642778f2733eb85b6c54f44f4aaac1bfa2cb2f04497f60234fd75ba3'

  it('open with the right password', async () => {
    expect(await decrypt(payload, 'hunter2')).toBe('# 标题\n\nSecret *text*.\n')
  })

  it('come back null for a wrong one', async () => {
    expect(await decrypt(payload, 'hunter3')).toBeNull()
  })

  it('throw for one this version cannot read, rather than taking it for a wrong password', async () => {
    await expect(decrypt('v2.600000.00.00.00', 'hunter2')).rejects.toThrow(/Not an encrypted block/)
  })
})

describe('documents', () => {
  const article = '---\ntitle: 日记\n# the author’s own comment\n---\n\nDear diary,\n\nnothing happened.\n'
  let locked: string

  beforeAll(async () => {
    locked = await encryptDocument(article, 'hunter2')
  })

  it('keep their front matter as written and the body in one block', () => {
    expect(locked.startsWith('---\ntitle: 日记\n# the author’s own comment\n---\n\n```bbg-encrypted\n')).toBe(true)
    expect(locked).not.toContain('diary')
  })

  it('leave nothing for an excerpt to give away', () => {
    expect(deriveExcerpt(stripFrontMatter(locked))).toBe('')
  })

  it('come back exactly as they were', async () => {
    expect(await decryptDocument(locked, 'hunter2')).toBe(article)
  })

  it('open a block pasted into a quote, keeping it quoted', async () => {
    const pasted = (await encryptDocument('one\n\ntwo\n', 'hunter2')).replace(/^/gm, '> ').replace(/> $/, '')
    const opened = await decryptDocument(`Before.\n\n${pasted}\nAfter.\n`, 'hunter2')

    expect(opened).toBe('Before.\n\n> one\n> \n> two\n\nAfter.\n')
  })
})
