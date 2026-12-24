import type { ColorScheme, MarkdownApi } from '@bbg-next/plugin'
import { definePlugin, injectStyle } from '@bbg-next/plugin'
import css from './style.css?inline'

let colourer: Promise<typeof import('./colour.ts')> | undefined
let currentScheme: ColorScheme = 'light'
let paintPalette: ((scheme: ColorScheme) => void) | undefined

/** Wraps a code block, and colours it once limn is in: only a page that shows code sends for it */
class BbgHighlight extends HTMLElement {
  #done = false

  connectedCallback(): void {
    const code = this.querySelector('pre > code')
    if (this.#done || !(code instanceof HTMLElement)) return
    this.#done = true

    colourer ??= import('./colour.ts').then(module => {
      injectStyle('bbg-plugin-highlight-tokens', module.tokenRules)
      paintPalette = scheme => injectStyle('bbg-plugin-highlight-palette', module.paletteCss(scheme))
      paintPalette(currentScheme)

      return module
    })
    colourer
      .then(async ({ colour }) => colour(code))
      .catch((cause: unknown) => console.error('bbg-next: cannot colour code', cause))
  }
}

export const setup = definePlugin(context => {
  injectStyle('bbg-plugin-highlight', css)
  context.onColorScheme(scheme => {
    currentScheme = scheme
    paintPalette?.(scheme)
  })
  customElements.define('bbg-highlight', BbgHighlight)

  const { rules } = context.require<MarkdownApi>('markdown').renderer
  const fence = rules['fence']
  rules['fence'] = (...args) => `<bbg-highlight data-bbg-plugin="highlight">${fence?.(...args) ?? ''}</bbg-highlight>\n`
})
