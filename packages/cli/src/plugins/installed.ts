import type { Diagnostic, PluginMeta, Vfs } from '@bbg-next/core'
import {
  parseOptions,
  parsePluginMeta,
  pluginConfigDir,
  pluginConfigPath,
  pluginDir,
  pluginMetaPath,
  pluginPath,
} from '@bbg-next/core'

/** A plugin's own metadata, paired with how the site configured it */
export interface InstalledPlugin {
  readonly meta: PluginMeta
  readonly options: Readonly<Record<string, unknown>>
  /** The runtime fetches a config only for these */
  readonly hasConfig: boolean
}

async function readConfig(vfs: Vfs, meta: PluginMeta, diagnostics: Diagnostic[]): Promise<InstalledPlugin | null> {
  const path = pluginConfigPath(meta.name)
  const bare = { meta, options: {}, hasConfig: false }

  if (!(await vfs.exists(path))) return bare

  if (!meta.configurable) {
    diagnostics.push({ level: 'warn', file: path, message: `${meta.name} reads no options. Delete this file.` })

    return bare
  }

  try {
    return { meta, options: parseOptions(await vfs.readFile(path)), hasConfig: true }
  } catch (cause) {
    diagnostics.push({ level: 'error', file: path, message: (cause as Error).message })

    return null
  }
}

/** Read, never executed: sync must not run plugin code, and a browser bundle may not survive Node */
export async function readInstalled(
  vfs: Vfs,
  names: readonly string[],
  diagnostics: Diagnostic[],
): Promise<readonly InstalledPlugin[]> {
  const installed: InstalledPlugin[] = []

  for (const name of names) {
    const path = pluginMetaPath(name)
    const fail = (message: string): void => void diagnostics.push({ level: 'error', file: path, message })

    if (!(await vfs.exists(pluginPath(name)))) {
      fail(`${pluginPath(name)} is missing. Install it with \`bbg-next plugin add <dir>\`.`)
      continue
    }

    let meta: PluginMeta
    try {
      meta = parsePluginMeta(JSON.parse(await vfs.readFile(path)))
    } catch (cause) {
      fail((cause as Error).message)
      continue
    }

    if (meta.name !== name) {
      fail(`Declares the name ${JSON.stringify(meta.name)} but sits in ${pluginDir(name)}`)
      continue
    }

    const configured = await readConfig(vfs, meta, diagnostics)
    if (configured !== null) installed.push(configured)
  }

  return installed
}

/** Without this a typo in the filename fails silently */
export async function reportStrayConfigs(vfs: Vfs, names: readonly string[], diagnostics: Diagnostic[]): Promise<void> {
  const wanted = new Set(names.map(name => pluginConfigPath(name)))

  for (const file of await vfs.list(pluginConfigDir)) {
    const path = `${pluginConfigDir}/${file}`
    if (!file.endsWith('.json') || wanted.has(path)) continue

    diagnostics.push({ level: 'warn', file: path, message: 'No plugin of this name is enabled, so nothing reads it.' })
  }
}
