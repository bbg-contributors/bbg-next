import { decryptDocument } from '@bbg-next/core'
import { describe, expect, it } from 'vitest'
import { answering, article, migrate, oldSite, page } from './helpers.ts'

// As the old editor's sjcl wrote them: `# 秘密\n\n只给知道密码的人看，[附件](notes.pdf)。\n` behind `hunter2`, and `藏起来的一段` behind `swordfish`
const lockedArticle =
  '{"iv":"gWerg3VrktqWhJakzyQzGw==","v":1,"iter":10000,"ks":128,"ts":64,"mode":"ccm","adata":"","cipher":"aes","salt":"78ivnbjNARU=","ct":"0uBjNqlJxrQF0/kYO8TPHvURAKfu14ooKC/oOLxZcYLSu2G54DcbFx+/zALiT1201TGMvPJG4eA7f6Wq1WHtPxQJdv2bd4c="}'
const lockedBlock =
  '{"iv":"iMsUsxIsdylGMxuuDO+x3A==","v":1,"iter":10000,"ks":128,"ts":64,"mode":"ccm","adata":"","cipher":"aes","salt":"Bu8rDf+Ef0A=","ct":"SoPAmMHlbaZMa8rwyTHGKTc0HuoXV1KVOAM="}'

describe('encrypted', () => {
  it('a whole article is opened with its password and locked again the bbg-next way', async () => {
    const vfs = oldSite(
      { 文章列表: [article('s.md', { 文章标题: '秘密', 是否加密: true })] },
      { 'data/articles/s.md': lockedArticle },
    )
    const { ask, asked } = answering('wrong', 'hunter2')

    await migrate(vfs, ask)

    expect(asked).toEqual([
      'Password for "秘密" (data/articles/s.md), empty to skip: ',
      'Wrong password. Password for "秘密" (data/articles/s.md), empty to skip: ',
    ])
    const migrated = await vfs.readFile('data/articles/s.md')
    expect(migrated).toMatch(/^---\ntitle: 秘密\n---\n\n```bbg-encrypted\n/)
    expect(await decryptDocument(migrated, 'hunter2')).toContain('只给知道密码的人看，[附件](../../notes.pdf)。')
  })

  it('a whole article left locked is kept as a draft', async () => {
    const vfs = oldSite({ 文章列表: [article('s.md', { 是否加密: true })] }, { 'data/articles/s.md': lockedArticle })

    const { messages } = await migrate(vfs, answering('').ask)

    expect(await vfs.readFile('data/articles/s.md')).toBe(`---\ntitle: s.md\ndraft: true\n---\n\n${lockedArticle}`)
    expect(messages).toContain(
      "data/articles/s.md: Still encrypted in the old editor's format, which bbg-next cannot open, so it is kept as a draft",
    )
  })

  it('a block within a page is opened with its own password and locked again', async () => {
    const body = `Open part.\n\n<partial_encrypted>\n${lockedBlock}\n</partial_encrypted>\n`
    const vfs = oldSite({ 页面列表: [page('p.md')] }, { 'data/pages/p.md': body })

    await migrate(vfs, answering('swordfish').ask)

    const migrated = await vfs.readFile('data/pages/p.md')
    expect(migrated).toContain('Open part.\n\n```bbg-encrypted\n')
    expect(migrated).not.toContain('partial_encrypted')
    expect(await decryptDocument(migrated, 'swordfish')).toContain('Open part.\n\n藏起来的一段\n')
  })

  it('an article marked encrypted but holding plain text is kept as a draft', async () => {
    const vfs = oldSite({ 文章列表: [article('s.md', { 是否加密: true })] }, { 'data/articles/s.md': 'Plain\n' })

    const { messages } = await migrate(vfs)

    expect(await vfs.readFile('data/articles/s.md')).toContain('draft: true')
    expect(messages).toContainEqual(expect.stringContaining('Marked encrypted but holds plain text'))
  })
})
