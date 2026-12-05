import type { LegacySite } from '../legacy/site.ts'
import type { DocumentContext } from './shared.ts'
import { pagesDir, stringifyFrontMatter } from '@bbg-next/core'
import { legacySyntax } from '../markdown/detect.ts'
import { warnDoc } from './shared.ts'

const whitespace = /\s+/g
const friendsTitles = { 'zh-CN': '友人帐', en: 'Friend book', ja: '友人帳' } as const

function friendsBody(friends: LegacySite['friends']): string {
  const line = (value: string): string => value.replace(whitespace, ' ').trim()
  const blocks =
    friends.source === ''
      ? friends.list.map(friend =>
          [
            `name: ${line(friend.name)}`,
            `url: ${line(friend.url)}`,
            ...(line(friend.avatar) === '' ? [] : [`avatar: ${line(friend.avatar)}`]),
            ...(line(friend.description) === '' ? [] : [`description: ${line(friend.description)}`]),
          ].join('\n'),
        )
      : [`source: ${friends.source}`]

  return `${[
    ...(friends.info === '' ? [] : [friends.info]),
    ...(blocks.length === 0 ? [] : [`\`\`\`bbg-friends\n${blocks.join('\n\n')}\n\`\`\``]),
  ].join('\n\n')}\n`
}

/** A page for the old built-in friends page, when it had anything on it, named clear of every page there is */
export function buildFriendsPage(
  context: DocumentContext,
  present: readonly string[],
  slugs: ReadonlyMap<string, string>,
): { readonly file: string; readonly content: string } | null {
  const { friends, lang, pages } = context.site
  if (!friends.enabled || (friends.list.length === 0 && friends.source === '' && friends.info === '')) return null

  const taken = new Set(slugs.values())
  let name = 'friends'
  for (let n = 2; taken.has(name) || present.includes(`${name}.md`); n += 1) name = `friends-${n}`
  const file = `${name}.md`
  const path = `${pagesDir}/${file}`

  if (friends.source !== '') {
    warnDoc(
      context,
      path,
      `The friends list comes from ${friends.source}, which the friends plugin reads only as a JSON array of { "name", "url", "avatar", "description" }: rewrite that file`,
    )
  }
  const found = legacySyntax(friends.info)
  if (found.length > 0) warnDoc(context, path, `Shows as written in bbg-next: ${found.join(', ')}`)

  const front = {
    title: friendsTitles[lang],
    // Right after the pages, where the old nav had it
    navOrder: pages.length + 1,
    ...(friends.comments ? {} : { comments: false }),
  }

  return { file, content: stringifyFrontMatter(front, friendsBody(friends)) }
}
