// @vitest-environment happy-dom
import type { ColorScheme, RenderedHandler, Route } from '@bbg-next/plugin'
import { createPluginContext } from '@bbg-next/plugin/testing'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { setup } from '../src/index.ts'

const init = vi.hoisted(() => vi.fn<(options: Readonly<Record<string, unknown>>) => Promise<void>>(async () => {}))
vi.mock('twikoo', () => ({ version: '2.0.9', init }))

let rendered: RenderedHandler = () => {}

function article(slug: string): Route {
  return { type: 'article', slug }
}

function view(route: Route, comments: boolean, element: HTMLElement = document.createElement('div')): HTMLElement {
  if (!element.isConnected) document.body.replaceChildren(element)
  rendered({ element, route, comments })

  return element
}

function host(): HTMLElement | null {
  return document.querySelector('.bbg-twikoo')
}

function threads(): unknown[] {
  return init.mock.calls.map(([{ path }]) => path)
}

describe('twikoo', () => {
  beforeAll(() => {
    setup(
      createPluginContext({
        options: { envId: 'https://twikoo.test', path: '/elsewhere' },
        site: { lang: 'ja' },
        onRendered: (handler: RenderedHandler) => {
          rendered = handler
        },
        onColorScheme: (handler: (scheme: ColorScheme) => void) => handler('light'),
      }),
    )
  })

  // A view without comments lets go of any thread.
  beforeEach(() => {
    view({ type: 'home', page: 1 }, false)
    init.mockClear()
  })

  it('loads the thread of the article on screen, in the site’s language, with a link its notifications can use', () => {
    const element = view(article('a'), true)

    expect(host()?.parentElement).toBe(element)
    expect(init).toHaveBeenCalledExactlyOnceWith({
      envId: 'https://twikoo.test',
      lang: 'ja',
      localeBaseUrl: 'https://cdn.jsdelivr.net/npm/twikoo@2.0.9/dist',
      el: host(),
      path: '/article/a/',
      href: `${location.origin}/article/a/`,
    })
  })

  it('keeps the thread while it stays on screen, and moves on to the next article’s', () => {
    const element = view(article('a'), true)
    const first = host()
    view(article('a'), true, element)
    view(article('b'), true, element)

    expect(host()).toBe(first)
    expect(threads()).toEqual(['/article/a/', '/article/b/'])
  })

  it('leaves a view without comments, and loads the thread afresh on the way back', () => {
    view(article('a'), true)
    view(article('b'), false)
    expect(host()).toBeNull()

    view(article('a'), true)
    expect(threads()).toEqual(['/article/a/', '/article/a/'])
  })
})
