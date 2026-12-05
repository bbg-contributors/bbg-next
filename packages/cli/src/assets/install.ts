import type { AssetKind, Meta } from './catalog.ts'
import type { PluginMeta, ThemeMeta, Vfs } from '@bbg-next/core'
import { resolve } from 'node:path'
import { isValidSlug } from '@bbg-next/core'
import { readBuilt, writeBundle } from './bundle.ts'
import { distOf, pluginKind, themeKind } from './catalog.ts'

// `source` is a built-in name or a directory holding a built bundle
async function install<M extends Meta>(
  kind: AssetKind<M>,
  vfs: Vfs,
  source: string,
  override: string | undefined,
): Promise<M> {
  const packageName = kind.packages.get(source)
  const built = await readBuilt(kind, packageName === undefined ? resolve(source) : distOf(packageName))
  const meta = { ...built.meta, name: override ?? built.meta.name }

  if (!isValidSlug(meta.name)) {
    throw new Error(
      `${JSON.stringify(meta.name)} is not usable as a ${kind.label} name; pass --name with a URL-safe one.`,
    )
  }

  await writeBundle(kind, vfs, { ...built, meta })

  return meta
}

export async function installPlugin(vfs: Vfs, source: string, override: string | undefined): Promise<PluginMeta> {
  return install(pluginKind, vfs, source, override)
}

export async function installTheme(vfs: Vfs, source: string, override: string | undefined): Promise<ThemeMeta> {
  return install(themeKind, vfs, source, override)
}
