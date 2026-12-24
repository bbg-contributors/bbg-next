// @vitest-environment happy-dom
import type { ColorScheme } from '@bbg-next/plugin'
import { createMarkdown } from '@bbg-next/core'
import { createPluginContext } from '@bbg-next/plugin/testing'
import { beforeAll, describe, expect, it } from 'vitest'
import { setup } from '../src/index.ts'

const md = createMarkdown()
let setScheme: (scheme: ColorScheme) => void = () => {}

beforeAll(() => {
  setup(
    createPluginContext({
      require: () => md,
      onColorScheme: (handler: (scheme: ColorScheme) => void) => {
        setScheme = handler
        handler('light')
      },
    }),
  )
})

/** Puts rendered markdown on the page, then waits out the fetch of limn and the colouring after it */
async function show(source: string): Promise<HTMLElement> {
  const element = document.createElement('div')
  element.innerHTML = md.render(source)
  document.body.replaceChildren(element)
  await import('../src/colour.ts')
  const code = element.querySelector('pre > code')
  if (code !== null && ![...code.classList].some(name => name.startsWith('language-'))) {
    await import('limn-hl/detect')
  }
  await new Promise(resolve => void setTimeout(resolve, 0))

  return element
}

describe('a code block', () => {
  it('comes wrapped in the element that colours it', () => {
    expect(md.render('```js\nconst a = 1\n```\n')).toBe(
      '<bbg-highlight data-bbg-plugin="highlight"><pre><code class="language-js">const a = 1\n</code></pre>\n</bbg-highlight>\n',
    )
  })

  it('named after a bbg- element is that element still', () => {
    expect(md.render('```bbg-friends\nname: B\n```\n')).not.toContain('bbg-highlight')
  })

  it('colours an explicit language without a wrapper class and escapes HTML', async () => {
    const element = await show('```nix\nlet msg = "<img src=x onerror=alert(1)>"; in msg\n```\n')
    const code = element.querySelector('code')

    expect(element.querySelector('.limn')).toBeNull()
    expect(code?.querySelector('[class^="limn-"]')).not.toBeNull()
    expect(code?.querySelector('img')).toBeNull()
    expect(code?.textContent).toBe('let msg = "<img src=x onerror=alert(1)>"; in msg\n')
  })

  it('switches token palette variables when the color scheme changes', async () => {
    await show('```js\nconst a = 1\n```\n')

    const tokens = document.getElementById('bbg-plugin-highlight-tokens')
    const palette = document.getElementById('bbg-plugin-highlight-palette')
    expect(tokens?.textContent).toContain('.limn-kwd')
    const lightCss = palette?.textContent
    expect(lightCss).toContain(':where(:root)')

    setScheme('dark')
    expect(palette?.textContent).toContain(':where(:root)')
    expect(palette?.textContent).not.toBe(lightCss)
  })

  it('is left as written in a language limn does not know or in plain text', async () => {
    const unknown = await show('```nosuchlanguage\nconst a = 1\n```\n')
    expect(unknown.querySelector('code')?.innerHTML).toBe('const a = 1\n')

    const plain = await show('```plain\nconst a = 1 < 2\n```\n')
    expect(plain.querySelector('code')?.innerHTML).toBe('const a = 1 &lt; 2\n')
  })

  it('is coloured by a guess when its fence names none', async () => {
    const element = await show('```\n#include <stdio.h>\nint main(void) { return 0; }\n```\n')

    expect(element.querySelector('code [class^="limn-"]')).not.toBeNull()
  })
})
