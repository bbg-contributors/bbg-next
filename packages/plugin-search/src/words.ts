import { wordFor } from '@bbg-next/plugin'

export interface SearchWords {
  readonly search: string
  readonly here: string
  readonly results: string
  readonly recent: string
  readonly nothing: string
  readonly clear: string
  readonly close: string
  readonly select: string
  readonly open: string
}

// Original theme wording, except `here` now covers a page as well as an article
const zh: SearchWords = {
  search: '在站点内搜索',
  here: '在当前页面中',
  results: '搜索结果',
  recent: '最近文章',
  nothing: '未找到结果',
  clear: '清除',
  close: '关闭',
  select: '选择',
  open: '打开',
}

const ja: SearchWords = {
  search: '検索...',
  here: 'このページ内',
  results: '検索結果',
  recent: '最近の記事',
  nothing: '検索結果はありません',
  clear: 'クリア',
  close: '閉じる',
  select: '選択',
  open: '開く',
}

const en: SearchWords = {
  search: 'Search something...',
  here: 'On this page',
  results: 'Results',
  recent: 'Recent articles',
  nothing: 'Could not find a result',
  clear: 'Clear',
  close: 'Close',
  select: 'Select',
  open: 'Open',
}

export function wordsFor(lang: string): SearchWords {
  return wordFor(lang, { zh, ja }, en)
}
