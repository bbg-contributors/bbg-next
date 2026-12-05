import type { Handlers } from './handlers.ts'
import type { Manifest, PluginIndexEntry, RouterConfig } from '@bbg-next/core'
import type { ColorScheme, PluginApi, PluginContext, Redirect, RenderedView, Renderer } from '@bbg-next/plugin'
import type { ColorSchemeControl, ShellAction } from '@bbg-next/view'
import { serializeRoute } from '@bbg-next/core'

interface PluginContextDeps {
  readonly manifest: Manifest
  readonly router: RouterConfig
  readonly colorScheme: ColorSchemeControl
  readonly rendered: Handlers<RenderedView>
  readonly schemes: Handlers<ColorScheme>
  readonly renderers: Map<string, Renderer>
  readonly redirects: Redirect[]
  readonly actions: ShellAction[]
  readonly apis: ReadonlyMap<string, PluginApi>
}

export function createPluginHostContext(
  deps: PluginContextDeps,
  entry: PluginIndexEntry,
  options: PluginContext['options'],
): PluginContext {
  const { manifest, router, colorScheme, rendered, schemes, renderers, redirects, actions, apis } = deps

  return {
    options,
    site: manifest.site,
    theme: { name: manifest.theme.name, version: manifest.theme.version },
    articles: manifest.articles,
    hidden: manifest.hidden,
    pages: manifest.pages,
    href: route => serializeRoute(route, router),
    onRendered: rendered.add,
    // Subscribed only once it has survived the first call, so a plugin that fails to start stays out
    onColorScheme: handler => {
      handler(colorScheme.current())
      schemes.add(handler)
    },
    // The first claim wins; sync reports any clash
    registerRenderer: (extension, render) => {
      if (!renderers.has(extension)) renderers.set(extension, render)
    },
    registerRedirect: redirect => void redirects.push(redirect),
    registerAction: action => void actions.push(action),
    require: <T extends PluginApi>(name: string): T => {
      if (!Object.hasOwn(entry.dependencies, name)) {
        throw new Error(`Plugin ${entry.name} requires ${JSON.stringify(name)} without declaring it in plugin.json`)
      }

      const api = apis.get(name)
      if (api === undefined) throw new Error(`Plugin ${JSON.stringify(name)} exposes no API`)

      return api as T
    },
  }
}
