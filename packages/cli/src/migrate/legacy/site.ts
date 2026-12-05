import type { LegacyArticle, LegacyFriend, LegacyPage } from './entries.ts'
import type { Json } from './json.ts'
import type { LegacyTheme } from './theme.ts'
import type { Vfs } from '@bbg-next/core'
import { dataDir } from '@bbg-next/core'
import { parseLegacyArticle, parseLegacyFriend, parseLegacyPage } from './entries.ts'
import { flag, group, isObject, list, text } from './json.ts'
import { parseLegacyTheme } from './theme.ts'

/** data/index.json as the old bbg editor wrote it. A key only later versions wrote falls back to the value their own upgrade gave it */
export const legacyIndexPath = `${dataDir}/index.json`

export interface LegacySite {
  readonly title: string
  readonly description: string
  readonly lang: 'zh-CN' | 'en' | 'ja'
  readonly footer: string
  readonly articlesPerPage: number
  readonly domain: string
  readonly atom: boolean
  readonly sitemap: boolean
  readonly articles: readonly LegacyArticle[]
  readonly pages: readonly LegacyPage[]
  readonly friends: {
    readonly enabled: boolean
    readonly info: string
    readonly list: readonly LegacyFriend[]
    /** The JSON file the list came from instead, `''` for none */
    readonly source: string
    readonly comments: boolean
  }
  readonly announcement: { readonly enabled: boolean; readonly homeOnly: boolean; readonly text: string }
  readonly menuLinks: readonly string[]
  readonly theme: LegacyTheme
  /** `waline` and `rustaline` are their servers, `''` when off */
  readonly comments: {
    readonly valine: boolean
    readonly disqus: boolean
    readonly waline: string
    readonly rustaline: string
  }
  /** Custom CSS or JS */
  readonly customCode: boolean
  readonly customText: boolean
  readonly licence: boolean
  /** Relative images resolve against the document's own directory rather than the site root */
  readonly imagesBesideDocument: boolean
  readonly imageViewer: boolean
}

const languages: Readonly<Record<string, LegacySite['lang']>> = { 简体中文: 'zh-CN', English: 'en', 日本語: 'ja' }

// A comment service's server, `''` while the service is off
function server(comments: Json, enabledKey: string, settingsKey: string): string {
  return flag(comments, enabledKey, false) ? text(group(comments, settingsKey), 'serverurl').trim() : ''
}

/** Throws on a file too broken to migrate from, before anything is written */
export async function readLegacySite(vfs: Vfs): Promise<LegacySite> {
  let blog: unknown
  try {
    blog = JSON.parse(await vfs.readFile(legacyIndexPath))
  } catch (cause) {
    throw new Error(`${legacyIndexPath} is not valid JSON: ${(cause as Error).message}`)
  }

  if (!isObject(blog)) throw new Error(`${legacyIndexPath} does not hold a bbg site`)
  for (const key of ['文章列表', '页面列表']) {
    if (blog[key] !== undefined && !Array.isArray(blog[key])) {
      throw new Error(`${key} in ${legacyIndexPath} is not a list`)
    }
  }

  const comments = group(blog, '全局评论设置')
  const markdown = group(blog, 'Markdown渲染配置')
  const perPage = Number(blog['文章列表中每页的文章数为'])

  return {
    title: text(blog, '博客标题').trim(),
    description: text(blog, '博客描述（副标题）'),
    lang: languages[text(blog, '网站语言')] ?? 'zh-CN',
    footer: text(blog, '底部信息（格式为markdown）'),
    articlesPerPage: Number.isInteger(perPage) && perPage >= 1 ? perPage : 10,
    domain: text(blog, '网站域名（包括https://）').trim(),
    atom: flag(blog, '在对文章列表进行修改后触发rss生成', false),
    sitemap: flag(blog, '在对文章或页面列表进行修改后触发sitemap.txt生成', false),
    articles: list(blog, '文章列表').map(parseLegacyArticle),
    pages: list(blog, '页面列表').map(parseLegacyPage),
    friends: {
      enabled: flag(blog, '启用内建友人帐页面', true),
      info: text(blog, '友人帐页面附加信息').trim(),
      list: list(blog, '友人帐').map(parseLegacyFriend),
      source: flag(blog, '友人帐来自json文件', false) ? text(blog, '若友人帐来自json文件，则地址为').trim() : '',
      comments: flag(blog, '友人帐页面允许评论', true),
    },
    announcement: {
      enabled: flag(blog, '启用网站公告', false),
      homeOnly: flag(blog, '网站公告仅在首页显示', true),
      text: text(blog, '网站公告').trim(),
    },
    menuLinks: list(blog, '菜单中的外部链接').map(link => text(link, '显示名称')),
    theme: parseLegacyTheme(blog),
    comments: {
      valine: flag(comments, '启用valine评论', false),
      disqus: flag(comments, '启用disqus评论', false),
      waline: server(comments, '启用waline评论', 'waline设置'),
      rustaline: server(comments, '启用rustaline评论', 'rustaline设置'),
    },
    customCode:
      (flag(blog, '启用自定义CSS', false) && text(blog, '自定义CSS').trim() !== '') ||
      (flag(blog, '启用自定义JS', false) && text(blog, '自定义JS').trim() !== ''),
    customText:
      flag(group(blog, '自定义界面文本'), '启用', false) && list(group(blog, '自定义界面文本'), '列表').length > 0,
    licence: !flag(blog, '不使用全站内容授权协议', false),
    imagesBesideDocument: flag(markdown, '使用markdown文件所在目录作为baseurl', true),
    imageViewer: flag(markdown, '在用户点击图片时显示图片查看器', true),
  }
}
