import type { MigratedDocuments } from '../documents/documents.ts'
import type { LegacySite } from '../legacy/site.ts'
import { pluginConfigPath } from '@bbg-next/core'
import { json } from '../legacy/json.ts'

export interface MigrationState {
  readonly plugins: string[]
  readonly writes: Map<string, string>
  readonly warn: (message: string) => void
}

function addCommentPlugin(
  state: MigrationState,
  plugin: string,
  service: string,
  options: object,
  threads: MigratedDocuments['threads'],
  stored: (path: string) => string,
): void {
  state.plugins.push(plugin)
  state.writes.set(pluginConfigPath(plugin), json(options))
  if (threads.length === 0) return

  state.warn(
    [
      `${service} files comments under the address of the article or page they are on, and each has a new address now. Change the url of the comments in the ${service} database from each old address to its new one, or they no longer show:`,
      ...threads.map(([from, to]) => `  ${from} → ${stored(to)}`),
    ].join('\n'),
  )
}

export function migrateComments(
  state: MigrationState,
  comments: LegacySite['comments'],
  threads: MigratedDocuments['threads'],
): void {
  if (comments.waline !== '') {
    addCommentPlugin(state, 'waline', 'Waline', { serverURL: comments.waline }, threads, path => path)
  }
  // Rustaline's server drops the trailing slash
  if (comments.rustaline !== '') {
    addCommentPlugin(state, 'rustaline', 'Rustaline', { server: comments.rustaline }, threads, path =>
      path.slice(0, -1),
    )
  }
  if (comments.valine) {
    state.warn('Valine comments are not carried over: bbg-next comes with rustaline, twikoo and waline')
  }
  if (comments.disqus) {
    state.warn('Disqus comments are not carried over: bbg-next comes with rustaline, twikoo and waline')
  }
}
