import process from 'node:process'
import { createNodeHost } from '@bbg-next/adapter/node'
import { loadSiteSettings } from '@bbg-next/core'
import { command } from 'clerc'
import { syncSite } from '../sync.ts'
import { reportDiagnostics, style } from '../terminal/report.ts'
import { dir, drafts, resolveSiteDir } from './flags.ts'

export const sync = command('sync [dir]', {
  description: 'Regenerate the manifest, the HTML shell, the feeds and the bundled assets',
  flags: {
    dir,
    drafts,
    force: {
      type: Boolean,
      description: 'Rewrite the bundled themes and plugins whatever version is installed',
      default: false,
    },
  },
  run: async ({ args, flags }) => {
    const { drafts: includeDrafts, force } = flags

    const { root, vfs } = createNodeHost(resolveSiteDir(flags, args))
    const site = await loadSiteSettings(vfs)
    const { diagnostics, updated } = await syncSite({ vfs, site, includeDrafts, force })

    reportDiagnostics(diagnostics)
    process.stdout.write(`${style.green('synced')} ${root} ${style.dim(`theme ${site.theme}`)}\n`)

    for (const item of updated) process.stdout.write(`  ${style.green('updated')} ${style.bold(item)}\n`)
  },
})
