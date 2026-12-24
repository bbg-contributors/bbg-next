import process from 'node:process'
import { createNodeHost } from '@bbg-next/adapter/node'
import { loadSiteSettings, pluginConfigPath } from '@bbg-next/core'
import { command } from 'clerc'
import { loadPlugins } from '../../plugins/load.ts'
import { syncSite } from '../../sync.ts'
import { reportDiagnostics, style } from '../../terminal/report.ts'
import { dir, drafts, rejectSiteArgument, resolveSiteDir } from '../flags.ts'

export const pluginRemove = command('remove <name> [dir]', {
  description: 'Disable a plugin and drop its files',
  flags: {
    dir,
    drafts,
  },
  run: async ({ args, flags }) => {
    const { name } = args
    const { vfs } = createNodeHost(resolveSiteDir(flags, args))
    await rejectSiteArgument(vfs, name, 'plugin', 'remove')
    const site = await loadSiteSettings(vfs)

    if (!site.plugins.includes(name)) throw new Error(`${name} is not enabled here.`)

    // Diagnostics dropped: the sync below reports the same ones
    const entries = await loadPlugins(vfs, site.plugins, [])
    const dependents = entries.filter(entry => Object.hasOwn(entry.dependencies, name))
    if (dependents.length > 0) {
      throw new Error(`${name} is needed by ${dependents.map(entry => entry.name).join(', ')}. Remove those first.`)
    }

    // Its config goes with it, or every later sync warns about it
    const config = pluginConfigPath(name)
    const hadConfig = await vfs.exists(config)
    if (hadConfig) await vfs.remove(config)

    const plugins = site.plugins.filter(item => item !== name)
    const { diagnostics } = await syncSite({ vfs, site: { ...site, plugins }, includeDrafts: flags.drafts })

    reportDiagnostics(diagnostics)
    process.stdout.write(`${style.green('removed')} ${style.bold(name)}${hadConfig ? ` ${style.dim(config)}` : ''}\n`)
  },
})
