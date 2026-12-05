import type { Diagnostic } from '@bbg-next/core'
import process from 'node:process'
import { createNodeHost } from '@bbg-next/adapter/node'
import { loadSiteSettings, pluginConfigPath } from '@bbg-next/core'
import { command } from 'clerc'
import { knownPlugins } from '../../assets/catalog.ts'
import { loadPlugins } from '../../plugins/load.ts'
import { reportDiagnostics, style } from '../../terminal/report.ts'
import { pluginAdd } from './add.ts'
import { pluginRemove } from './remove.ts'

export const plugin = command('plugin [dir]', {
  description: 'List the plugins this site has installed',
  commands: [pluginAdd, pluginRemove],
  run: async ({ args }) => {
    const { vfs } = createNodeHost(args.dir ?? '.')
    const site = await loadSiteSettings(vfs)

    if (site.plugins.length === 0) {
      process.stdout.write(`${style.dim('no plugins')}\n  ${style.dim('built in:')} ${knownPlugins.join(', ')}\n`)

      return
    }

    // Read from disk rather than the manifest, so the answer is current rather than last-synced
    const diagnostics: Diagnostic[] = []
    const entries = await loadPlugins(vfs, site.plugins, diagnostics)
    const active = new Map(entries.map(entry => [entry.name, entry]))

    for (const name of site.plugins) {
      const entry = active.get(name)
      if (entry === undefined) {
        process.stdout.write(`  ${style.bold(name)} ${style.red('inactive')}\n`)
        continue
      }

      const renders =
        entry.extensions.length === 0
          ? ''
          : ` ${style.dim(`renders ${entry.extensions.map(extension => `.${extension}`).join(' ')}`)}`
      const needs =
        Object.keys(entry.dependencies).length === 0
          ? ''
          : ` ${style.dim(`needs ${Object.keys(entry.dependencies).join(', ')}`)}`
      const config = entry.hasConfig ? ` ${style.dim(pluginConfigPath(entry.name))}` : ''

      process.stdout.write(`  ${style.bold(entry.name)} ${style.dim(`v${entry.version}`)}${renders}${needs}${config}\n`)
    }

    reportDiagnostics(diagnostics)
  },
})
