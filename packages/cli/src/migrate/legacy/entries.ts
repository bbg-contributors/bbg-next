import type { Json } from './json.ts'
import { flag, strings, text } from './json.ts'

export interface LegacyArticle {
  readonly file: string
  readonly title: string
  readonly tags: readonly string[]
  readonly excerpt: string
  /** Epoch ms, `null` when never set */
  readonly created: number | null
  readonly updated: number | null
  readonly pinned: boolean
  readonly hidden: boolean
  readonly comments: boolean
  readonly encrypted: boolean
}

export interface LegacyPage {
  readonly file: string
  readonly title: string
  readonly inNav: boolean
  readonly navLabel: string
  readonly comments: boolean
  /** Opened as a file of its own rather than rendered as markdown */
  readonly standalone: boolean
}

export interface LegacyFriend {
  readonly name: string
  readonly url: string
  readonly avatar: string
  readonly description: string
}

// Epoch ms since 20240518. Before that the editor kept a date, which its own upgrade turned into 8:00 that morning by adding eight hours, as this does
function timestamp(entry: Json, key: string, dateKey: string): number | null {
  const value = entry[key]
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null

  const date = entry[dateKey]
  const ms = typeof date === 'string' ? Date.parse(date) + 28_800_000 : Number.NaN

  return Number.isFinite(ms) ? ms : null
}

export function parseLegacyArticle(entry: Json): LegacyArticle {
  return {
    file: text(entry, '文件名'),
    title: text(entry, '文章标题').trim(),
    tags: strings(entry, '标签'),
    excerpt: text(entry, '摘要').trim(),
    created: timestamp(entry, '创建时间（时间戳）', '创建日期'),
    updated: timestamp(entry, '修改时间（时间戳）', '修改日期'),
    pinned: flag(entry, '是否置顶', false),
    hidden: flag(entry, '是否隐藏', false),
    comments: flag(entry, '启用评论', false),
    encrypted: flag(entry, '是否加密', false),
  }
}

export function parseLegacyPage(entry: Json): LegacyPage {
  return {
    file: text(entry, '文件名'),
    title: text(entry, '页面标题').trim(),
    inNav: flag(entry, '是否显示在菜单中', true),
    navLabel: text(entry, '若显示在菜单中，则在菜单中显示为').trim(),
    comments: flag(entry, '启用评论', false),
    standalone: flag(entry, '这是一个完整的html', false),
  }
}

export function parseLegacyFriend(entry: Json): LegacyFriend {
  return {
    name: text(entry, '名称'),
    url: text(entry, '链接'),
    avatar: text(entry, '图标'),
    description: text(entry, '简介'),
  }
}
