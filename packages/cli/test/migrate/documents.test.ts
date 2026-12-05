import { describe, expect, it } from 'vitest'
import { article, manifestOf, migrate, oldSite, page } from './helpers.ts'

describe('articles', () => {
  it('keep their file names, with what the list said of them as front matter', async () => {
    const vfs = oldSite(
      {
        文章列表: [
          article('hKx3pTa7.md', {
            文章标题: '第一篇',
            标签: ['随笔', ''],
            摘要: '摘要一',
            '创建时间（时间戳）': Date.parse('2024-06-01T10:00:00Z'),
            '修改时间（时间戳）': Date.parse('2024-06-02T10:00:00Z'),
            是否置顶: true,
            启用评论: false,
          }),
          article('my article.md', { 文章标题: 'My article', '创建时间（时间戳）': 0, 是否隐藏: true }),
        ],
      },
      { 'data/articles/hKx3pTa7.md': 'Body one.\n', 'data/articles/my article.md': '\uFEFFBody two.\n' },
    )

    const { site } = await migrate(vfs)

    expect(await vfs.readFile('data/articles/hKx3pTa7.md')).toBe(
      '---\ntitle: 第一篇\ntags:\n  - 随笔\ncreated: 2024-06-01T10:00:00.000Z\nupdated: 2024-06-02T10:00:00.000Z\npinned: true\nexcerpt: 摘要一\ncomments: false\n---\n\nBody one.\n',
    )
    const { articles, hidden } = await manifestOf(vfs, site)
    expect(articles.map(entry => [entry.file, entry.slug])).toEqual([['hKx3pTa7.md', 'hKx3pTa7']])
    expect(hidden.map(entry => [entry.file, entry.slug, entry.created])).toEqual([['my article.md', 'my-article', 0]])
  })

  it('dated before 20240518 get the eight hours the old editor gave them', async () => {
    const vfs = oldSite({ 文章列表: [article('a.md', { 创建日期: '2022-01-05' })] }, { 'data/articles/a.md': 'A\n' })

    const { site } = await migrate(vfs)

    expect((await manifestOf(vfs, site)).articles[0]?.created).toBe(Date.parse('2022-01-05T08:00:00Z'))
  })

  it('an entry that cannot be used is dropped, and a file in no list kept as a draft', async () => {
    const vfs = oldSite(
      {
        文章列表: [
          article('gone.md'),
          article('notes.txt'),
          article('a/b.md'),
          article('kept.md', { '创建时间（时间戳）': 2 }),
          article('kept.md'),
        ],
      },
      { 'data/articles/notes.txt': 'notes', 'data/articles/kept.md': 'Kept\n', 'data/articles/stray.md': 'Stray\n' },
    )

    const { messages, site } = await migrate(vfs)

    expect(await vfs.readFile('data/articles/notes.txt')).toBe('notes')
    expect(await vfs.readFile('data/articles/stray.md')).toBe('---\ntitle: stray\ndraft: true\n---\n\nStray\n')
    expect((await manifestOf(vfs, site)).articles.map(entry => entry.slug)).toEqual(['kept'])
    expect(messages).toEqual([
      'data/index.json: data/articles/gone.md is missing; its entry was dropped',
      'data/index.json: data/articles/notes.txt is not a .md file; its entry was dropped',
      'data/index.json: "a/b.md" is not a file directly in data/articles, which is all bbg-next reads; its entry was dropped',
      'data/index.json: data/articles/kept.md is listed twice; its entry was dropped',
      'data/articles/stray.md: Was in no list of the old editor, so never shown: kept as a draft',
      expect.stringContaining('licence'),
    ])
  })
})

describe('pages', () => {
  it('keep their place in the nav, their label and whether they are in it at all', async () => {
    const vfs = oldSite(
      {
        页面列表: [
          page('Q3xkP7mWc2Rt.md', { 页面标题: '关于', '若显示在菜单中，则在菜单中显示为': '关于我' }),
          page('aaa.md', { 页面标题: 'Links', 是否显示在菜单中: false, 启用评论: true }),
        ],
      },
      { 'data/pages/Q3xkP7mWc2Rt.md': 'About\n', 'data/pages/aaa.md': 'Links\n' },
    )

    const { site } = await migrate(vfs)

    const { pages } = await manifestOf(vfs, site)
    expect(pages.map(entry => [entry.slug, entry.navLabel, entry.showInNav, entry.comments])).toEqual([
      ['Q3xkP7mWc2Rt', '关于我', true, false],
      ['aaa', 'Links', false, true],
    ])
  })

  it('of raw HTML are left as they are', async () => {
    const vfs = oldSite(
      { 页面列表: [page('raw.html', { 这是一个完整的html: true })] },
      { 'data/pages/raw.html': '<p>' },
    )

    const { messages } = await migrate(vfs)

    expect(await vfs.readFile('data/pages/raw.html')).toBe('<p>')
    expect(messages).toContain(
      'data/pages/raw.html: A page of raw HTML, which bbg-next cannot show among its pages: left as it is, still at its own address',
    )
  })
})

describe('the friends page', () => {
  const friends = [
    { 名称: '小明', 链接: 'https://xm.example', 简介: '写\n代码的', 图标: 'https://xm.example/a.png' },
    { 名称: 'B', 链接: 'https://b.example', 简介: '', 图标: '' },
  ]

  it('holds the friends in a bbg-friends fence, after the pages, and is where old links to it go', async () => {
    const vfs = oldSite(
      { 页面列表: [page('about.md')], 友人帐: friends, 友人帐页面附加信息: '常来玩', 友人帐页面允许评论: false },
      { 'data/pages/about.md': 'About\n' },
    )

    const { site } = await migrate(vfs)

    expect(await vfs.readFile('data/pages/friends.md')).toBe(
      '---\ntitle: 友人帐\nnavOrder: 2\ncomments: false\n---\n\n常来玩\n\n```bbg-friends\nname: 小明\nurl: https://xm.example\navatar: https://xm.example/a.png\ndescription: 写 代码的\n\nname: B\nurl: https://b.example\n```\n',
    )
    expect(await vfs.readFile('data/plugins/legacy-routes.json')).toBe('{\n  "friends": "friends"\n}\n')
    expect(site.plugins).toContain('friends')
    expect((await manifestOf(vfs, site)).pages.map(entry => entry.slug)).toEqual(['about', 'friends'])
  })

  it('takes a name no page has', async () => {
    const vfs = oldSite({ 页面列表: [page('friends.md')], 友人帐: friends }, { 'data/pages/friends.md': 'Mine\n' })

    const { site } = await migrate(vfs)

    expect(await vfs.readFile('data/plugins/legacy-routes.json')).toBe('{\n  "friends": "friends-2"\n}\n')
    expect((await manifestOf(vfs, site)).pages.map(entry => entry.slug)).toEqual(['friends', 'friends-2'])
  })
})
