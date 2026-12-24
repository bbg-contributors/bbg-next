import process from 'node:process'
import { createNodeHost } from '@bbg-next/adapter/node'
import { loadSiteSettings } from '@bbg-next/core'
import { command } from 'clerc'
import { writeBundle } from '../../assets/bundle.ts'
import { themeKind } from '../../assets/catalog.ts'
import { prepareTheme } from '../../assets/install.ts'
import { syncSite } from '../../sync.ts'
import { reportDiagnostics, style } from '../../terminal/report.ts'
import { dir, drafts, resolveSiteDir } from '../flags.ts'

export const themeAdd = command('add <source> [dir]', {
  description: 'Copy a built theme into the site and switch to it',
  flags: {
    name: { type: String, description: 'Install under this name instead of the directory’s', default: '' },
    dir,
    drafts,
  },
  run: async ({ args, flags }) => {
    const built = await prepareTheme(args.source, flags.name === '' ? undefined : flags.name)
    const { vfs } = createNodeHost(resolveSiteDir(flags, args))
    const site = await loadSiteSettings(vfs)

    await writeBundle(themeKind, vfs, built)
    const { meta } = built
    const { diagnostics } = await syncSite({
      vfs,
      site: { ...site, theme: meta.name },
      includeDrafts: flags.drafts,
    })

    reportDiagnostics(diagnostics)
    process.stdout.write(`${style.green('theme')} ${style.bold(meta.name)} ${style.dim(`v${meta.version}`)}\n`)
  },
})
