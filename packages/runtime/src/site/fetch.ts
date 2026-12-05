import type { Manifest, RouterConfig } from '@bbg-next/core'
import { manifestPath, parseOptions } from '@bbg-next/core'

// no-cache revalidates rather than trusting a stale copy after a deploy
const fresh: RequestInit = { cache: 'no-cache' }

export function resolve(path: string): string {
  return new URL(path, document.baseURI).href
}

export async function fetchText(path: string, init?: RequestInit): Promise<string> {
  const response = await fetch(resolve(path), init)
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${path}`)

  return response.text()
}

export async function loadManifest(): Promise<Manifest> {
  return JSON.parse(await fetchText(manifestPath, fresh)) as Manifest
}

/** A theme's or a plugin's config. One that cannot be read leaves it on `{}`: a blog is no place to fail loudly at a visitor */
export async function loadOptions(path: string): Promise<Readonly<Record<string, unknown>>> {
  try {
    return parseOptions(await fetchText(path, fresh))
  } catch (cause) {
    console.error(`bbg-next: cannot read ${path}`, cause)

    return {}
  }
}

/** From the document, not the manifest, so the two cannot disagree about where the site is served */
export function routerOf(manifest: Manifest): RouterConfig {
  return { mode: manifest.site.router.mode, base: new URL('./', document.baseURI).pathname }
}
