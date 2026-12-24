import { command } from 'clerc'
import { pluginAdd } from './add.ts'
import { pluginList } from './list.ts'
import { pluginRemove } from './remove.ts'

export const plugin = command('plugin', {
  description: 'Manage site plugins',
  commands: [pluginList, pluginAdd, pluginRemove],
})
