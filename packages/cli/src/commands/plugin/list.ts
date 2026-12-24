import type { Diagnostic } from '@bbg-next/core'
import process from 'node:process'
import { createNodeHost } from '@bbg-next/adapter/node'
import { loadSiteSettings, manifestPath, pluginConfigPath } from '@bbg-next/core'
import { command } from 'clerc'
import { knownPlugins } from '../../assets/catalog.ts'
import { loadPlugins } from '../../plugins/load.ts'
import { reportDiagnostics, style } from '../../terminal/report.ts'
import { dir, resolveSiteDir } from '../flags.ts'

export const pluginList = command('list [dir]', {
  description: 'List available plugins, marking the ones installed in this site',
  flags: { dir },
  run: async ({ args, flags }) => {
    const explicitDir = flags.dir !== undefined || args.dir !== undefined
    const { vfs } = createNodeHost(resolveSiteDir(flags, args))

    if (!explicitDir && !(await vfs.exists(manifestPath))) {
      for (const name of knownPlugins) process.stdout.write(`  ${name}\n`)

      return
    }

    const site = await loadSiteSettings(vfs)

    // Read from disk rather than the manifest, so the answer is current rather than last-synced
    const diagnostics: Diagnostic[] = []
    const entries = await loadPlugins(vfs, site.plugins, diagnostics)
    const installed = new Set(site.plugins)
    const active = new Map(entries.map(entry => [entry.name, entry]))
    const names = [...new Set([...knownPlugins, ...site.plugins])]

    for (const name of names) {
      if (!installed.has(name)) {
        process.stdout.write(`  ${name}\n`)
        continue
      }

      const entry = active.get(name)
      if (entry === undefined) {
        process.stdout.write(`${style.red('*')} ${style.bold(name)} ${style.red('inactive')}\n`)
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

      process.stdout.write(
        `${style.green('*')} ${style.bold(entry.name)} ${style.dim(`v${entry.version}`)}${renders}${needs}${config}\n`,
      )
    }

    reportDiagnostics(diagnostics)
  },
})
