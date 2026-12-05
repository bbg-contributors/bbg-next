import type { Manifest, Route } from '@bbg-next/core'
import type { ColorScheme, PluginApi, PluginModule, Redirect, RenderedView, Renderer } from '@bbg-next/plugin'
import type { ColorSchemeControl, PluginInfo, ShellAction } from '@bbg-next/view'
import { createMarkdown, defaultExtensions, pluginConfigPath, pluginPath, serializeRoute } from '@bbg-next/core'
import { loadOptions, resolve, routerOf } from '../site/fetch.ts'
import { createPluginHostContext } from './context.ts'
import { createHandlers, reportPluginError } from './handlers.ts'

export type PluginLoader = (url: string) => Promise<PluginModule>

const importPlugin: PluginLoader = async url => (await import(/* @vite-ignore */ url)) as PluginModule

export interface RendererRegistry {
  /** By suffix, falling back to markdown */
  readonly for: (file: string) => Renderer
  /** The footer is markdown whatever else is installed */
  readonly markdown: Renderer
}

export interface PluginHost {
  readonly renderers: RendererRegistry
  readonly rendered: (view: RenderedView) => void
  /** The route the first plugin to know `url` gives it, `null` when none does */
  readonly redirect: (url: URL) => Route | null
  /** The plugins whose setup went through, in load order: what the theme is told is running */
  readonly started: readonly PluginInfo[]
  readonly actions: readonly ShellAction[]
}

const markdownPlugin = 'markdown'

function resolveRedirect(redirects: readonly Redirect[], url: URL): Route | null {
  for (const redirect of redirects) {
    try {
      const route = redirect(url)
      if (route !== null) return route
    } catch (cause) {
      reportPluginError('a plugin failed while handling an address', cause)
    }
  }

  return null
}

/** Must finish before the first render: a plugin extending markdown has to get at it first */
export async function setupPlugins(
  manifest: Manifest,
  colorScheme: ColorSchemeControl,
  load: PluginLoader = importPlugin,
): Promise<PluginHost> {
  const renderers = new Map<string, Renderer>()
  const redirects: Redirect[] = []
  const actions: ShellAction[] = []
  const apis = new Map<string, PluginApi>()
  const ready = new Set([markdownPlugin])

  const rendered = createHandlers<RenderedView>('a render')
  const schemes = createHandlers<ColorScheme>('a colour scheme change')
  colorScheme.subscribe(schemes.fire)

  const router = routerOf(manifest)
  const md = createMarkdown(
    router.mode === 'hash' ? (route, fragment) => serializeRoute(route, router, fragment) : undefined,
  )
  const markdown: Renderer = (source, context) => md.render(source, context)
  apis.set(markdownPlugin, md)
  // Claimed rather than dispatched (`for` already falls back to markdown) so no plugin can take these over
  for (const extension of defaultExtensions) renderers.set(extension, markdown)

  // Every download starts up front: nothing may queue behind the plugin ahead of it
  const pending = manifest.plugins.map(entry => {
    const loading = load(resolve(pluginPath(entry.name)))
    // A skipped plugin is never awaited, and an unhandled rejection is noise
    void loading.catch(() => {})

    const options = entry.hasConfig ? loadOptions(pluginConfigPath(entry.name)) : Promise.resolve({})

    return { entry, loading, options }
  })

  const state = { manifest, router, colorScheme, rendered, schemes, renderers, redirects, actions, apis }
  const started: PluginInfo[] = []

  for (const { entry, loading, options } of pending) {
    const unmet = Object.keys(entry.dependencies).filter(name => !ready.has(name))
    if (unmet.length > 0) {
      reportPluginError(`skipping plugin ${entry.name}: it needs ${unmet.join(', ')}, which did not load`)
      continue
    }

    try {
      const api = (await loading).setup(createPluginHostContext(state, entry, await options))
      ready.add(entry.name)
      started.push({ name: entry.name, version: entry.version })
      if (api !== undefined) apis.set(entry.name, api)
    } catch (cause) {
      reportPluginError(`plugin ${entry.name} failed to start`, cause)
    }
  }

  return {
    started,
    actions,
    rendered: rendered.fire,
    redirect: url => resolveRedirect(redirects, url),
    renderers: {
      markdown,
      for: file => renderers.get(file.slice(file.lastIndexOf('.') + 1)) ?? markdown,
    },
  }
}
