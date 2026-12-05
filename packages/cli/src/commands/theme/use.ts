import process from 'node:process'
import { createNodeHost } from '@bbg-next/adapter/node'
import { loadSiteSettings } from '@bbg-next/core'
import { command } from 'clerc'
import { syncSite } from '../../sync.ts'
import { reportDiagnostics, style } from '../../terminal/report.ts'
import { drafts } from '../flags.ts'

export const themeUse = command('use <name> [dir]', {
  description: 'Switch the site to another theme',
  flags: {
    drafts,
  },
  run: async ({ args, flags }) => {
    const { dir, name } = args
    const { vfs } = createNodeHost(dir ?? '.')
    const site = await loadSiteSettings(vfs)
    const { diagnostics } = await syncSite({ vfs, site: { ...site, theme: name }, includeDrafts: flags.drafts })

    reportDiagnostics(diagnostics)
    process.stdout.write(
      name === site.theme
        ? `${style.green('theme')} ${style.bold(name)} ${style.dim('(unchanged)')}\n`
        : `${style.green('theme')} ${style.dim(`${site.theme} →`)} ${style.bold(name)}\n`,
    )
  },
})
