import process from 'node:process'
import { createNodeHost } from '@bbg-next/adapter/node'
import { loadSiteSettings } from '@bbg-next/core'
import { command } from 'clerc'
import { knownThemes } from '../../assets/catalog.ts'
import { style } from '../../terminal/report.ts'
import { dir, resolveSiteDir } from '../flags.ts'
import { themeAdd } from './add.ts'
import { themeUse } from './use.ts'

export const theme = command('theme [dir]', {
  description: 'List the available themes, marking the one in use',
  flags: { dir },
  commands: [themeUse, themeAdd],
  run: async ({ args, flags }) => {
    const { vfs } = createNodeHost(resolveSiteDir(flags, args))
    const site = await loadSiteSettings(vfs)

    // The one in use may have been copied in rather than shipped
    const names = knownThemes.includes(site.theme) ? knownThemes : [...knownThemes, site.theme]

    for (const name of names) {
      process.stdout.write(name === site.theme ? `${style.green('*')} ${style.bold(name)}\n` : `  ${name}\n`)
    }
  },
})
