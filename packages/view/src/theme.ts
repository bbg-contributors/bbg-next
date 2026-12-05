import type { ColorSchemeControl } from './scheme.ts'

/** A plugin that set up without failing, for a theme that dresses up to go with it */
export interface PluginInfo {
  readonly name: string
  readonly version: string
}

/** Whatever a theme cannot work out on its own */
export interface ThemeContext {
  readonly colorScheme: ColorSchemeControl
  /** The site's brand colour as `#rrggbb`, if it set one. How it becomes a palette is entirely the theme's call */
  readonly seed: string | undefined
  /** From `data/themes/<name>.json`, `{}` without one. Unvalidated: validate what you read */
  readonly options: Readonly<Record<string, unknown>>
  /** In load order */
  readonly plugins: readonly PluginInfo[]
}

/** The runtime calls `register()` exactly once. Set whichever shared tokens you can on `:root` so plugins, and the runtime's own password box, blend in: `--bbg-fg`, `--bbg-muted`, `--bbg-accent`, `--bbg-on-accent`, `--bbg-bg`, `--bbg-surface`, `--bbg-border`, `--bbg-radius` and `--bbg-shadow`. To fit a plugin closer, set the `--bbg-<plugin>-*` properties it documents, or repeat one of its selectors under an element of your own, unlayered, like `bbg-outlet .bbg-friend`: the extra element outranks the plugin's rule whichever stylesheet loads first. Buttons the runtime and plugins draw carry `bbg-button`, for you to restyle the same way or add effects to. Files a theme brings beside its bundle, fonts say, are listed under `assets` in theme.json to be installed with it, and found with `new URL(path, import.meta.url)` */
export interface ThemeModule {
  readonly register: (context: ThemeContext) => void
}

/** Header and footer both take a `ShellModel`. A view's element stays on screen from one view of its kind to the next and is handed each new model, so update only what differs, and leave alone what plugins have put into it. Hyphens are required by the HTML spec */
export const themeElements = {
  header: 'bbg-nav',
  footer: 'bbg-footer',
  articleList: 'bbg-article-list',
  archive: 'bbg-archive-view',
  article: 'bbg-article-view',
  page: 'bbg-page-view',
} as const

export type ThemeElements = Record<keyof typeof themeElements, CustomElementConstructor>

/** Keyed on `id`: calling it again replaces that stylesheet in place, which is how a theme or plugin repaints */
export function injectStyle(id: string, css: string): void {
  const existing = document.getElementById(id)
  if (existing !== null) {
    existing.textContent = css

    return
  }

  const style = document.createElement('style')
  style.id = id
  style.textContent = css
  document.head.append(style)
}

/** What you draw yourself, in the site's language, keyed on its first subtag. `fallback` is what every other language gets */
export function wordFor<T>(lang: string, words: Readonly<Record<string, T>>, fallback: T): T {
  return words[lang.slice(0, 2).toLowerCase()] ?? fallback
}

/** What a theme's `register` calls. Idempotent: both the stylesheet and the definitions need guarding */
export function defineTheme(styleId: string, css: string, elements: ThemeElements): void {
  injectStyle(styleId, css)

  for (const slot of Object.keys(elements) as (keyof ThemeElements)[]) {
    const tag = themeElements[slot]
    if (customElements.get(tag) === undefined) customElements.define(tag, elements[slot])
  }
}
