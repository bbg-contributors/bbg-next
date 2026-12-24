import process from 'node:process'
import { createNodeHost } from '@bbg-next/adapter/node'
import { manifestPath } from '@bbg-next/core'
import { command } from 'clerc'
import { legacyIndexPath } from '../migrate/legacy/site.ts'
import { migrateSite } from '../migrate/migrate.ts'
import { syncSite } from '../sync.ts'
import { withPasswordPrompt } from '../terminal/prompt.ts'
import { reportDiagnostics, style } from '../terminal/report.ts'
import { dir, resolveSiteDir } from './flags.ts'

export const migrate = command('migrate [dir]', {
  description: 'Turn a site made by the old bbg editor into a bbg-next site, in place',
  flags: { dir },
  run: async ({ args, flags }) => {
    const targetDir = resolveSiteDir(flags, args)
    const { root, vfs } = createNodeHost(targetDir)

    if (await vfs.exists(manifestPath)) throw new Error(`${root} is a bbg-next site already.`)
    if (!(await vfs.exists(legacyIndexPath))) {
      throw new Error(`No ${legacyIndexPath} here. Is this a site made by the old bbg editor?`)
    }

    const migrated = await withPasswordPrompt(async ask => migrateSite(vfs, ask))
    const { diagnostics } = await syncSite({ vfs, site: migrated.site, includeDrafts: false })
    reportDiagnostics([...migrated.diagnostics, ...diagnostics])

    process.stdout.write(`${style.green('migrated')} ${root}\n  ${style.dim('next:')} bbg-next preview ${targetDir}\n`)
  },
})
