// The runtime/plugin contract. A plugin extends what gets rendered, or reacts to what was

/** Re-exported so a plugin only ever depends on this package */
export type { ArticleEntry, PageEntry, RenderContext, Route, SiteSettings } from '@bbg-next/core'
export { type ColorScheme, injectStyle, type ShellAction, wordFor } from '@bbg-next/view'
export {
  definePlugin,
  type MarkdownApi,
  type PluginApi,
  type PluginContext,
  type PluginModule,
  type PluginSetup,
  type Redirect,
  type RenderedHandler,
  type RenderedView,
  type Renderer,
  type ThemeInfo,
} from './context.ts'
export { readString, readStrings } from './options.ts'
export { permalink, threadPath } from './urls.ts'
