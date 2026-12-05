import { describe, expect, it } from 'vitest'
import { article, migrate, oldSite, page } from './helpers.ts'

describe('settings', () => {
  it('become the site’s, the old file going', async () => {
    const vfs = oldSite({
      博客标题: 'Old blog',
      '博客描述（副标题）': 'Hello',
      网站语言: 'English',
      '底部信息（格式为markdown）': '© **me**',
      文章列表中每页的文章数为: '5',
      '网站域名（包括https://）': 'https://me.github.io/blog/index.html',
      在对文章列表进行修改后触发rss生成: true,
      全局主题设置: { 标题栏背景颜色: '#E8590C' },
    })

    const { site } = await migrate(vfs)

    expect(site).toMatchObject({
      title: 'Old blog',
      description: 'Hello',
      lang: 'en',
      footer: '© **me**',
      articlesPerPage: 5,
      url: 'https://me.github.io',
      router: { mode: 'hash', base: '/blog/' },
      atom: true,
      sitemap: false,
      seed: '#E8590C',
      theme: 'default-theme',
    })
    expect(await vfs.exists('data/index.json')).toBe(false)
  })

  it('switch on the plugins for what the old site showed', async () => {
    const vfs = oldSite({
      启用网站公告: true,
      网站公告仅在首页显示: false,
      网站公告: 'Hi **all**',
      全局评论设置: { 启用waline评论: true, waline设置: { serverurl: 'https://waline.example' } },
      全局主题设置: {
        是否使用背景图像: true,
        '若使用背景图像，设置为': { '将网站根目录下的background.webp作为背景图像': true },
        '是否启用live2d-widget': true,
        'live2d-widget设置': {
          widget路径: 'https://fastly.jsdelivr.net/gh/stevenjoezhang/live2d-widget@latest/',
          tips路径: '',
          api路径: 'https://fastly.jsdelivr.net/gh/fghrsh/live2d_api/',
          功能设置: { hitokoto: true, asteroids: false, 'switch-model': true, info: false, quit: true },
        },
      },
    })

    const { site } = await migrate(vfs)

    expect(site.plugins).toEqual(['legacy-routes', 'search', 'announcement', 'image-viewer', 'waline', 'live2d'])
    expect(JSON.parse(await vfs.readFile('data/plugins/announcement.json'))).toEqual({
      text: 'Hi **all**',
      routes: ['home', 'article', 'page'],
    })
    expect(JSON.parse(await vfs.readFile('data/plugins/waline.json'))).toEqual({ serverURL: 'https://waline.example' })
    expect(JSON.parse(await vfs.readFile('data/plugins/live2d.json'))).toEqual({
      cdnPath: 'https://fastly.jsdelivr.net/gh/fghrsh/live2d_api/',
      tools: ['hitokoto', 'switch-model', 'quit'],
    })
    expect(JSON.parse(await vfs.readFile('data/themes/default-theme.json'))).toEqual({ wallpaper: 'background.webp' })
  })
})

describe('waline comments', () => {
  it('is told each old address that took comments and its new one, both as Waline stores them', async () => {
    const vfs = oldSite(
      {
        文章列表: [article('my article.md'), article('你好.md'), article('quiet.md', { 启用评论: false })],
        页面列表: [page('Q3.md', { 启用评论: true })],
        友人帐: [{ 名称: 'B', 链接: 'https://b.example' }],
        全局评论设置: { 启用waline评论: true, waline设置: { serverurl: 'https://waline.example' } },
      },
      {
        'data/articles/my article.md': 'A\n',
        'data/articles/你好.md': 'B\n',
        'data/articles/quiet.md': 'C\n',
        'data/pages/Q3.md': 'D\n',
      },
    )

    const { messages } = await migrate(vfs)

    expect(messages).toContain(
      [
        'data/index.json: Waline files comments under the address of the article or page they are on, and each has a new address now. Change the url of the comments in the Waline database from each old address to its new one, or they no longer show:',
        '  article=my article.md → /article/my-article/',
        '  article=你好.md → /article/你好/',
        '  page=Q3.md → /page/Q3/',
        '  internal=friendbook → /page/friends/',
      ].join('\n'),
    )
  })
})

describe('rustaline comments', () => {
  it('keep their server, and are told each new address as Rustaline stores it, without the trailing slash', async () => {
    const vfs = oldSite(
      {
        文章列表: [article('my article.md')],
        全局评论设置: { 启用rustaline评论: true, rustaline设置: { serverurl: 'https://rustaline.example' } },
      },
      { 'data/articles/my article.md': 'A\n' },
    )

    const { site, messages } = await migrate(vfs)

    expect(site.plugins).toContain('rustaline')
    expect(JSON.parse(await vfs.readFile('data/plugins/rustaline.json'))).toEqual({
      server: 'https://rustaline.example',
    })
    expect(messages).toContain(
      [
        'data/index.json: Rustaline files comments under the address of the article or page they are on, and each has a new address now. Change the url of the comments in the Rustaline database from each old address to its new one, or they no longer show:',
        '  article=my article.md → /article/my-article',
      ].join('\n'),
    )
  })
})
