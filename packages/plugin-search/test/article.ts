import type { ArticleEntry } from '@bbg-next/plugin'

export function article(slug: string, title: string, excerpt = '', tags: string[] = []): ArticleEntry {
  return { slug, file: `${slug}.md`, title, tags, created: 0, updated: 0, pinned: false, excerpt, comments: true }
}
