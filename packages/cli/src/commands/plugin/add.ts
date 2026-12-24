import process from 'node:process'
import { createNodeHost } from '@bbg-next/adapter/node'
import { loadSiteSettings, pluginConfigPath } from '@bbg-next/core'
import { command } from 'clerc'
import { writeBundle } from '../../assets/bundle.ts'
import { pluginKind } from '../../assets/catalog.ts'
import { preparePlugin } from '../../assets/install.ts'
import { syncSite } from '../../sync.ts'
import { reportDiagnostics, style } from '../../terminal/report.ts'
import { dir, drafts, resolveSiteDir } from '../flags.ts'

export const pluginAdd = command('add <source> [dir]', {
  description: 'Copy a built plugin into the site and enable it',
  flags: {
    name: { type: String, description: 'Install under this name instead of the plugin’s own', default: '' },
    dir,
    drafts,
  },
  run: async ({ args, flags }) => {
    const built = await preparePlugin(args.source, flags.name === '' ? undefined : flags.name)
    const { vfs } = createNodeHost(resolveSiteDir(flags, args))
    const site = await loadSiteSettings(vfs)

    await writeBundle(pluginKind, vfs, built)
    const { meta } = built

    // Re-adding refreshes the files, which is how a plugin gets updated
    const already = site.plugins.includes(meta.name)
    const plugins = already ? site.plugins : [...site.plugins, meta.name]

    // Never over one the author already wrote
    const config = pluginConfigPath(meta.name)
    const scaffolded = meta.configurable && !(await vfs.exists(config))
    if (scaffolded) await vfs.writeFile(config, '{}\n')

    const { diagnostics } = await syncSite({ vfs, site: { ...site, plugins }, includeDrafts: flags.drafts })
    reportDiagnostics(diagnostics)

    const label = already ? 'updated' : 'added'
    process.stdout.write(`${style.green(label)} ${style.bold(meta.name)} ${style.dim(`v${meta.version}`)}\n`)

    if (meta.requiredOptions.length > 0) {
      process.stdout.write(`  ${style.dim(`set ${meta.requiredOptions.join(', ')} in ${config}`)}\n`)
    } else if (scaffolded) {
      process.stdout.write(`  ${style.dim(`configure it in ${config}`)}\n`)
    }
  },
})
