import type { Diagnostic, PluginIndexEntry, Vfs } from '@bbg-next/core'
import { readInstalled, reportStrayConfigs } from './installed.ts'
import { resolvePluginOrder } from './order.ts'

export async function loadPlugins(
  vfs: Vfs,
  names: readonly string[],
  diagnostics: Diagnostic[],
): Promise<readonly PluginIndexEntry[]> {
  await reportStrayConfigs(vfs, names, diagnostics)

  return resolvePluginOrder(await readInstalled(vfs, names, diagnostics), diagnostics)
}
