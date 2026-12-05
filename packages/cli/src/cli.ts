import type { Cli } from 'clerc'
import { completions } from '@clerc/plugin-completions'
import { updateNotifier } from '@clerc/plugin-update-notifier'
import { cli } from 'clerc'
import pkg from '../package.json' with { type: 'json' }
import { decrypt } from './commands/encryption/decrypt.ts'
import { encrypt } from './commands/encryption/encrypt.ts'
import { init } from './commands/init.ts'
import { migrate } from './commands/migrate.ts'
import { plugin } from './commands/plugin/plugin.ts'
import { preview } from './commands/preview.ts'
import { sync } from './commands/sync.ts'
import { theme } from './commands/theme/theme.ts'

export function buildCli(): Cli {
  return cli({
    name: 'bbg-next',
    description: 'A static blog generator',
    version: pkg.version,
    use: [updateNotifier({ packageName: pkg.name })],
    commands: [init, migrate, sync, preview, theme, plugin, encrypt, decrypt, completions()],
  })
}
