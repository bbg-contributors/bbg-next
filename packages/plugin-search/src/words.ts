import { wordFor } from '@bbg-next/plugin'

export interface SearchWords {
  readonly search: string
  readonly keyword: string
  readonly here: string
  readonly results: string
  readonly nothing: string
  readonly close: string
}

// Original theme wording, except `here` now covers a page as well as an article
const zh: SearchWords = {
  search: '在站点内搜索',
  keyword: '关键词',
  here: '在当前页面中',
  results: '搜索结果',
  nothing: '未找到结果',
  close: '关闭',
}

const ja: SearchWords = {
  search: '検索...',
  keyword: 'キーワード',
  here: 'このページ内',
  results: '検索結果',
  nothing: '検索結果はありません',
  close: '閉じる',
}

const en: SearchWords = {
  search: 'Search something...',
  keyword: 'Keyword',
  here: 'On this page',
  results: 'Results',
  nothing: 'Could not find a result',
  close: 'Close',
}

export function wordsFor(lang: string): SearchWords {
  return wordFor(lang, { zh, ja }, en)
}
