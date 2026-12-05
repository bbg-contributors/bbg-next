import type { AssetKind, Meta } from './catalog.ts'
import type { Vfs } from '@bbg-next/core'
import { access, readdir, readFile, stat } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'

/** A build ready to copy in, with every file its assets hold, relative to its directory */
export interface Built<M extends Meta> {
  readonly dir: string
  readonly meta: M
  readonly files: readonly string[]
}

/** Every theme and plugin pins index.js as its bundle name */
export async function bundleIn(dir: string): Promise<string> {
  const bundle = join(dir, 'index.js')

  try {
    await access(bundle)
  } catch {
    throw new Error(`No index.js in ${dir}; build it first (\`pnpm build\` for a workspace package).`)
  }

  return bundle
}

async function filesOf(dir: string, asset: string, label: string): Promise<string[]> {
  const path = join(dir, asset)

  let directory: boolean
  try {
    directory = (await stat(path)).isDirectory()
  } catch {
    throw new Error(`${label}.json in ${dir} lists ${asset}, which is not there; build it first?`)
  }
  if (!directory) return [asset]

  const entries = await readdir(path, { recursive: true, withFileTypes: true })

  return entries
    .filter(entry => entry.isFile())
    .map(entry => relative(dir, join(entry.parentPath, entry.name)).split(sep).join('/'))
}

export async function readBuilt<M extends Meta>(kind: AssetKind<M>, dir: string): Promise<Built<M>> {
  await bundleIn(dir)

  let raw: string
  try {
    raw = await readFile(join(dir, `${kind.label}.json`), 'utf8')
  } catch {
    throw new Error(`No ${kind.label}.json in ${dir}; every ${kind.label} ships one beside its bundle.`)
  }

  const meta = kind.parse(JSON.parse(raw))
  // Gathered before anything is removed, so a build missing a file leaves the installed one working
  const files = (await Promise.all(meta.assets.map(async asset => filesOf(dir, asset, kind.label)))).flat()

  return { dir, meta, files }
}

/** Copying is the whole install; a site has no package.json, so there is nothing to resolve. It starts from an empty directory, so nothing an earlier version brought outlives it */
export async function writeBundle<M extends Meta>(
  kind: AssetKind<M>,
  vfs: Vfs,
  { dir, meta, files }: Built<M>,
): Promise<void> {
  const target = kind.dir(meta.name)

  await vfs.remove(target)
  await vfs.copyIn(join(dir, 'index.js'), kind.bundlePath(meta.name))
  for (const file of files) await vfs.copyIn(join(dir, file), `${target}/${file}`)
  await vfs.writeFile(kind.metaPath(meta.name), `${JSON.stringify(meta, null, 2)}\n`)
}
