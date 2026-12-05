import type { PluginMeta, ThemeMeta } from '@bbg-next/core'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  parsePluginMeta,
  parseThemeMeta,
  pluginDir,
  pluginMetaPath,
  pluginPath,
  themeDir,
  themeMetaPath,
  themePath,
} from '@bbg-next/core'

export interface Meta {
  readonly name: string
  readonly version: string
  readonly assets: readonly string[]
}

/** Themes and plugins are installed the same way; only these six things differ */
export interface AssetKind<M extends Meta> {
  /** Also names the metadata file, `<label>.json` */
  readonly label: string
  readonly parse: (input: unknown) => M
  readonly dir: (name: string) => string
  readonly bundlePath: (name: string) => string
  readonly metaPath: (name: string) => string
  /** Name -> the workspace package this CLI ships it in */
  readonly packages: ReadonlyMap<string, string>
}

export const themeKind: AssetKind<ThemeMeta> = {
  label: 'theme',
  parse: parseThemeMeta,
  dir: themeDir,
  bundlePath: themePath,
  metaPath: themeMetaPath,
  packages: new Map([
    ['default-theme', '@bbg-next/default-theme'],
    ['default-theme-vue', '@bbg-next/default-theme-vue'],
  ]),
}

export const pluginKind: AssetKind<PluginMeta> = {
  label: 'plugin',
  parse: parsePluginMeta,
  dir: pluginDir,
  bundlePath: pluginPath,
  metaPath: pluginMetaPath,
  packages: new Map([
    ['announcement', '@bbg-next/plugin-announcement'],
    ['friends', '@bbg-next/plugin-friends'],
    ['highlight', '@bbg-next/plugin-highlight'],
    ['hitokoto', '@bbg-next/plugin-hitokoto'],
    ['image-viewer', '@bbg-next/plugin-image-viewer'],
    ['legacy-routes', '@bbg-next/plugin-legacy-routes'],
    ['live2d', '@bbg-next/plugin-live2d'],
    ['math', '@bbg-next/plugin-math'],
    ['rustaline', '@bbg-next/plugin-rustaline'],
    ['search', '@bbg-next/plugin-search'],
    ['twikoo', '@bbg-next/plugin-twikoo'],
    ['waline', '@bbg-next/plugin-waline'],
  ]),
}

/** Suggestions, not a gate: anything copied in with `theme add` is equally valid */
export const knownThemes = [...themeKind.packages.keys()]
export const knownPlugins = [...pluginKind.packages.keys()]
export const defaultTheme = 'default-theme'

export function distOf(packageName: string): string {
  return join(dirname(fileURLToPath(import.meta.resolve(`${packageName}/package.json`))), 'dist')
}
