import process from 'node:process'
import { createNodeHost } from '@bbg-next/adapter/node'
import { loadSiteSettings } from '@bbg-next/core'
import { command } from 'clerc'
import { installTheme } from '../../assets/install.ts'
import { syncSite } from '../../sync.ts'
import { reportDiagnostics, style } from '../../terminal/report.ts'
import { drafts } from '../flags.ts'

export const themeAdd = command('add <source> [dir]', {
  description: 'Copy a built theme into the site and switch to it',
  flags: {
    name: { type: String, description: 'Install under this name instead of the directory’s', default: '' },
    drafts,
  },
  run: async ({ args, flags }) => {
    const { dir, source } = args
    const { vfs } = createNodeHost(dir ?? '.')
    const site = await loadSiteSettings(vfs)

    const meta = await installTheme(vfs, source, flags.name === '' ? undefined : flags.name)
    const { diagnostics } = await syncSite({
      vfs,
      site: { ...site, theme: meta.name },
      includeDrafts: flags.drafts,
    })

    reportDiagnostics(diagnostics)
    process.stdout.write(`${style.green('theme')} ${style.bold(meta.name)} ${style.dim(`v${meta.version}`)}\n`)
  },
})
