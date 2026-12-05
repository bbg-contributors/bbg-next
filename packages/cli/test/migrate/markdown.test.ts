import { describe, expect, it } from 'vitest'
import { article, migrate, oldSite, page } from './helpers.ts'

describe('what was written for the old theme', () => {
  it('is reported and left as it is, and code is never read', async () => {
    const old = '<info-hint>Hi</info-hint> said<ref url="https://x">X</ref> $a^2$ <iframe src="x"></iframe>\n'
    const sample = '```\n<warning-hint>shown as code</warning-hint> $1 and $2\n```\n\n`<ref>` in `$code$`\n'
    const vfs = oldSite(
      { 文章列表: [article('old.md'), article('sample.md')] },
      { 'data/articles/old.md': old, 'data/articles/sample.md': sample },
    )

    const { messages } = await migrate(vfs)

    expect(await vfs.readFile('data/articles/old.md')).toContain(old)
    expect(messages.filter(message => message.includes('Shows as written'))).toEqual([
      'data/articles/old.md: Shows as written in bbg-next: hint boxes, <ref>, HTML (<iframe>)',
    ])
  })

  it('switches on the plugins that colour code and typeset formulas, as the old theme did', async () => {
    const vfs = oldSite(
      { 文章列表: [article('code.md'), article('maths.md')] },
      { 'data/articles/code.md': '```js\nconst a = 1\n```\n', 'data/articles/maths.md': 'So $a^2+b^2=c^2$.\n' },
    )

    expect((await migrate(vfs)).site.plugins).toEqual(['legacy-routes', 'search', 'image-viewer', 'highlight', 'math'])
  })

  it('takes no price for a formula, nor one on a page, where the old theme never typeset them', async () => {
    const vfs = oldSite(
      { 文章列表: [article('shop.md')], 页面列表: [page('about.md')] },
      { 'data/articles/shop.md': 'It costs $5 and $10.\n', 'data/pages/about.md': 'So $a^2$.\n' },
    )

    expect((await migrate(vfs)).site.plugins).not.toContain('math')
  })

  it('links relatively from the site root, and images from beside the document unless told otherwise', async () => {
    const body = '[cv](resume.pdf) ![p](pic.png) [a](https://x.example) [b](#top) [c](/abs) `[d](code.md)`\n'
    const files = { 'data/articles/a.md': body }

    const beside = oldSite({ 文章列表: [article('a.md')] }, files)
    await migrate(beside)
    expect(await beside.readFile('data/articles/a.md')).toContain(
      '[cv](../../resume.pdf) ![p](pic.png) [a](https://x.example) [b](#top) [c](/abs) `[d](code.md)`',
    )

    const fromRoot = oldSite(
      { 文章列表: [article('a.md')], Markdown渲染配置: { 使用markdown文件所在目录作为baseurl: false } },
      files,
    )
    await migrate(fromRoot)
    expect(await fromRoot.readFile('data/articles/a.md')).toContain('![p](../../pic.png)')
  })
})
