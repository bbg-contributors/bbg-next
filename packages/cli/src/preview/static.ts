import type { Buffer } from 'node:buffer'
import { readFile, stat } from 'node:fs/promises'
import { join, normalize, relative, resolve, sep } from 'node:path'

export const mimeTypes: Readonly<Record<string, string>> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
}

export interface Served {
  /** What was actually read: a directory resolves to its index.html. Type the response from this */
  readonly path: string
  readonly body: Buffer
}

/** `null` if the path tries to escape the root */
export function safeResolve(root: string, pathname: string): string | null {
  let decoded: string
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return null
  }

  const target = resolve(root, `.${normalize(decoded)}`)
  const rel = relative(root, target)
  if (rel.startsWith(`..${sep}`) || rel === '..') return null

  return target
}

export async function readIfFile(path: string): Promise<Served | null> {
  try {
    const info = await stat(path)
    if (info.isDirectory()) return await readIfFile(join(path, 'index.html'))
    if (!info.isFile()) return null

    return { path, body: await readFile(path) }
  } catch {
    return null
  }
}
