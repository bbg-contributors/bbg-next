import { readString } from '@bbg-next/plugin'

// A page lists its friends in a `bbg-friends` fence: `key: value` lines, a blank line between one friend and the next

type Fields = Readonly<Record<string, unknown>>

export interface Friend {
  readonly name: string
  readonly url: string
  readonly avatar: string | null
  readonly description: string
}

const blankLine = /\n[ \t]*\n/

export function blocks(source: string): Fields[] {
  return source.split(blankLine).flatMap(block => {
    const fields: Record<string, string> = {}
    for (const line of block.split('\n')) {
      const colon = line.indexOf(':')
      if (colon !== -1) fields[line.slice(0, colon).trim()] = line.slice(colon + 1).trim()
    }

    return Object.keys(fields).length === 0 ? [] : [fields]
  })
}

/** An http(s) address or nothing: `javascript:` above all must not become a link */
export function webAddress(value: string, base: URL): string | null {
  if (value === '') return null

  try {
    const url = new URL(value, base)

    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}

export function parseFriend(fields: Fields, base: URL): Friend | null {
  const name = readString(fields, 'name', '')
  const url = webAddress(readString(fields, 'url', ''), base)
  if (name === '' || url === null) return null

  return {
    name,
    url,
    avatar: webAddress(readString(fields, 'avatar', ''), base),
    description: readString(fields, 'description', ''),
  }
}

/** JSON array of friends with the same keys a block has, and addresses relative to the file itself */
export async function fetchFriends(source: string): Promise<Friend[]> {
  const response = await fetch(source)
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${source}`)

  const list: unknown = await response.json()
  if (!Array.isArray(list)) throw new TypeError(`${source} does not hold a JSON array`)

  const base = new URL(source)

  return list.flatMap((item: unknown) => {
    const found = typeof item === 'object' && item !== null ? parseFriend(item as Fields, base) : null

    return found === null ? [] : [found]
  })
}
