import type { Built } from './bundle.ts'
import type { AssetKind, Meta } from './catalog.ts'
import type { PluginMeta, ThemeMeta, Vfs } from '@bbg-next/core'
import { access, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { isValidSlug, manifestPath } from '@bbg-next/core'
import { readBuilt, writeBundle } from './bundle.ts'
import { distOf, pluginKind, themeKind } from './catalog.ts'

async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path)

    return true
  } catch {
    return false
  }
}

async function resolveBuilt<M extends Meta>(kind: AssetKind<M>, source: string): Promise<Built<M>> {
  const packageName = kind.packages.get(source)
  if (packageName !== undefined) return readBuilt(kind, distOf(packageName))

  const target = resolve(source)
  let info
  try {
    info = await stat(target)
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code !== 'ENOENT') throw cause

    const isBareName = !source.includes('/') && !source.includes('\\') && !source.startsWith('.')
    if (isBareName) {
      throw new Error(
        `Unknown ${kind.label} ${JSON.stringify(source)}. Built in: ${[...kind.packages.keys()].join(', ')}.`,
      )
    }
    throw new Error(`No such ${kind.label} directory: ${target}.`)
  }

  if (!info.isDirectory()) throw new Error(`${target} is not a directory.`)

  if (!(await pathExists(join(target, 'index.js'))) && (await pathExists(join(target, manifestPath)))) {
    throw new Error(
      `${target} is a bbg-next site, not a ${kind.label}. Did you omit the ${kind.label} name? Try \`bbg-next ${kind.label} add <${kind.label}> --dir ${source}\`.`,
    )
  }

  return readBuilt(kind, target)
}

async function prepare<M extends Meta>(
  kind: AssetKind<M>,
  source: string,
  override: string | undefined,
): Promise<Built<M>> {
  const built = await resolveBuilt(kind, source)
  const meta = { ...built.meta, name: override ?? built.meta.name }

  if (!isValidSlug(meta.name)) {
    throw new Error(
      `${JSON.stringify(meta.name)} is not usable as a ${kind.label} name; pass --name with a URL-safe one.`,
    )
  }

  return { ...built, meta }
}

export async function preparePlugin(source: string, override: string | undefined): Promise<Built<PluginMeta>> {
  return prepare(pluginKind, source, override)
}

export async function prepareTheme(source: string, override: string | undefined): Promise<Built<ThemeMeta>> {
  return prepare(themeKind, source, override)
}

export async function installPlugin(vfs: Vfs, source: string, override: string | undefined): Promise<PluginMeta> {
  const built = await preparePlugin(source, override)
  await writeBundle(pluginKind, vfs, built)

  return built.meta
}
