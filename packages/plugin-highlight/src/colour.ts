import type { ColorScheme } from '@bbg-next/plugin'
import { all } from 'limn-hl/lang'
import { cssVarRules, cssVars, HtmlRenderer } from 'limn-hl/render'
import { githubDark, githubLight } from 'limn-hl/theme'

const languagePrefix = 'language-'
const registry = all()
const renderer = new HtmlRenderer({ classes: true, wrapper: 'none' })
let detector: Promise<typeof import('limn-hl/detect')> | undefined

export const tokenRules = cssVarRules()

/** Zero-specificity `:where(:root)` lets themes override `--limn-*` even though this sheet loads lazily; `.limn` background never applies under `wrapper: 'none'` */
export function paletteCss(scheme: ColorScheme): string {
  return `:where(:root) {\n${cssVars(scheme === 'dark' ? githubDark : githubLight)}}`
}

function fenceLanguage(code: HTMLElement): string | undefined {
  for (const name of code.classList) {
    if (name.startsWith(languagePrefix) && name.length > languagePrefix.length) {
      return name.slice(languagePrefix.length)
    }
  }

  return undefined
}

/** By the fence's language, or by a guess where it names none. Unknown and plain fences are left as written */
export async function colour(code: HTMLElement): Promise<void> {
  const text = code.textContent ?? ''
  const language = fenceLanguage(code)
  const target = language ?? (await (detector ??= import('limn-hl/detect'))).detectIn(text, registry)
  const grammar = registry.lookup(target)
  if (grammar === undefined || grammar.name === 'plain') return

  code.innerHTML = renderer.highlight(registry, text, grammar.name)
}
