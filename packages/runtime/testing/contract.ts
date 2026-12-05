import type { PluginModule } from '@bbg-next/plugin'
import type { ThemeModule } from '@bbg-next/view'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { start } from '../src/boot.ts'
import { click, flush, outlet, stubFetch, stubFetchWithProbe, tagHref, visit } from './fixture.ts'

/** Every theme must pass this unchanged. Wiring only, and one theme per file: `customElements` is per document */
export function describeThemeContract(theme: ThemeModule): void {
  // One happy-dom document is shared here, so a stale click listener would preventDefault first
  let teardown: (() => void) | undefined

  // the real loader imports an absolute http URL, which Node cannot do
  async function boot(hash = '', setup?: PluginModule['setup']): Promise<void> {
    document.body.innerHTML = '<bbg-outlet></bbg-outlet>'
    location.hash = hash

    if (setup !== undefined) stubFetchWithProbe()

    teardown = await start(async () => theme, setup === undefined ? undefined : async () => ({ setup }))
    await flush()
  }

  beforeEach(() => void stubFetch())

  afterEach(() => {
    teardown?.()
    teardown = undefined
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    location.hash = ''
  })

  describe('shell', () => {
    it('renders the nav, the list and the footer', async () => {
      await boot()

      expect(outlet().querySelector('bbg-nav')?.textContent).toContain('我的博客')
      expect(outlet().querySelector('bbg-article-list')).not.toBeNull()
      // the runtime renders the footer markdown, the theme only inserts it
      expect(outlet().querySelector('bbg-footer')?.innerHTML).toContain('<strong>me</strong>')
    })
  })

  describe('archive', () => {
    it('lists every listed article, and never a hidden one', async () => {
      await boot('#/archive')

      const archive = outlet().querySelector('bbg-archive-view')
      for (const title of ['第一篇文章', 'Second', 'Third']) expect(archive?.textContent).toContain(title)
      expect(archive?.textContent).not.toContain('神秘的文章')
    })

    it('links a card’s tags to their page, which lists only the articles carrying one', async () => {
      await boot()

      click(outlet().querySelector(`a[href="${tagHref}"]`) as Element)
      await flush()

      const archive = outlet().querySelector('bbg-archive-view')
      expect(archive?.textContent).toContain('第一篇文章')
      expect(archive?.textContent).not.toContain('Second')
    })

    it('is linked from the nav, which marks it on a tag’s page too', async () => {
      await boot(tagHref)

      expect(outlet().querySelector('bbg-nav a[href="#/archive"]')?.getAttribute('aria-current')).toBe('page')
    })
  })

  describe('navigation', () => {
    it('intercepts a click, pushes history and renders the article', async () => {
      await boot()

      click(outlet().querySelector('.bbg-card-title a') as Element)
      await flush()

      expect(location.hash).toBe('#/article/first')
      expect(outlet().querySelector('bbg-article-view')?.textContent).toContain('Heading')
      expect(document.title).toContain('第一篇文章')
    })

    it('resolves a hidden article by direct link and marks it unlisted', async () => {
      await boot('#/article/secret')

      const view = outlet().querySelector('bbg-article-view')
      expect(view?.textContent).toContain('神秘的文章')
      expect(view?.querySelector('.bbg-unlisted')).not.toBeNull()
    })

    // The shell is sent again as the marks move; a theme that only rendered it once would keep marking the first
    it('marks the nav link to what is on screen, and moves the mark along', async () => {
      const marked = (): string | undefined =>
        outlet().querySelector('.bbg-site-nav [aria-current="page"]')?.textContent ?? undefined

      await boot()
      expect(marked()).toBeUndefined()

      click(outlet().querySelector('.bbg-site-nav a') as Element)
      await flush()
      expect(marked()).toBe('About')

      location.hash = '#/'
      dispatchEvent(new PopStateEvent('popstate', { state: { route: { type: 'home', page: 1 } } }))
      await flush()
      expect(marked()).toBeUndefined()
    })

    it('keeps the shell on screen as the reader moves, rather than drawing it again', async () => {
      await boot()
      const link = outlet().querySelector('.bbg-site-nav a')
      const footer = outlet().querySelector('bbg-footer strong')

      click(link as Element)
      await flush()

      expect(outlet().querySelector('.bbg-site-nav a')).toBe(link)
      expect(outlet().querySelector('bbg-footer strong')).toBe(footer)
    })

    it('scrolls to the heading the URL names once the article is in', async () => {
      const scrolled = vi.spyOn(Element.prototype, 'scrollIntoView')
      await boot('#/article/first#Heading')

      expect(scrolled.mock.contexts).toEqual([outlet().querySelector('.bbg-content h1')])
    })

    it('moves within an article without rendering it again', async () => {
      await boot('#/article/first')
      const article = outlet().querySelector('bbg-article-view')
      const scrolled = vi.spyOn(Element.prototype, 'scrollIntoView')

      click(outlet().querySelector('.bbg-anchor') as Element)
      await flush()

      expect(location.hash).toBe('#/article/first#Heading')
      expect(outlet().querySelector('bbg-article-view')).toBe(article)
      expect(scrolled.mock.contexts).toEqual([outlet().querySelector('.bbg-content h1')])
    })

    // The browser would restore a position before the view is back, so the runtime does it once the view has rendered
    it('takes the reader back to where they left the list', async () => {
      await boot()
      const list: unknown = history.state
      scrollTo({ top: 80, behavior: 'instant' })

      click(outlet().querySelector('.bbg-card-title a') as Element)
      await flush()
      expect(scrollY).toBe(0)

      location.hash = '#/'
      dispatchEvent(new PopStateEvent('popstate', { state: list }))
      await flush()

      expect(outlet().querySelector('bbg-article-list')).not.toBeNull()
      expect(scrollY).toBe(80)
    })

    it('takes the reader back within an article without rendering it again', async () => {
      await boot('#/article/first')
      const top: unknown = history.state
      const article = outlet().querySelector('bbg-article-view')
      scrollTo({ top: 30, behavior: 'instant' })

      click(outlet().querySelector('.bbg-anchor') as Element)
      await flush()
      scrollTo({ top: 400, behavior: 'instant' })

      location.hash = '#/article/first'
      dispatchEvent(new PopStateEvent('popstate', { state: top }))
      await flush()

      expect(scrollY).toBe(30)
      expect(outlet().querySelector('bbg-article-view')).toBe(article)
    })

    it('follows an address-bar edit to where it points', async () => {
      await boot('#/article/first')
      const article = outlet().querySelector('bbg-article-view')
      const scrolled = vi.spyOn(Element.prototype, 'scrollIntoView')

      location.hash = '#/article/first#Heading'
      dispatchEvent(new PopStateEvent('popstate', { state: null }))
      await flush()

      expect(scrolled.mock.contexts).toEqual([outlet().querySelector('.bbg-content h1')])
      expect(outlet().querySelector('bbg-article-view')).toBe(article)
    })
  })

  describe('neighbouring articles', () => {
    const href = (rel: 'prev' | 'next'): string | null | undefined =>
      outlet().querySelector(`a[rel="${rel}"]`)?.getAttribute('href')

    it('link an article to the one written just before it and the one just after', async () => {
      await boot('#/article/second')

      expect(href('prev')).toBe('#/article/third')
      expect(href('next')).toBe('#/article/first')
    })

    it('leave an unlisted article out of the way', async () => {
      await boot('#/article/secret')

      expect(outlet().querySelector('a[rel="prev"], a[rel="next"]')).toBeNull()
    })
  })

  describe('markdown', () => {
    it('opens an encrypted block into markdown rendered as the page around it is', async () => {
      await boot('#/page/about')

      const block = outlet().querySelector('bbg-encrypted')
      const input = block?.querySelector('input')
      if (!block || !input) throw new Error('no encrypted block drawn')

      input.value = 'hunter2'
      block.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }))

      await vi.waitFor(() => expect(block.querySelector('img')?.getAttribute('src')).toBe('data/pages/pic.png'))
      expect(block.querySelector('h2 > a.bbg-anchor')?.getAttribute('href')).toBe('#/page/about#Locked')
    })

    it('keeps the permalink a heading opens with', async () => {
      await boot('#/article/first')

      const heading = outlet().querySelector('.bbg-content h1')
      expect(heading?.id).toBe('Heading')
      expect(heading?.firstElementChild?.matches('a.bbg-anchor[href="#/article/first#Heading"]')).toBe(true)
    })
  })

  describe('plugins', () => {
    // The hook fires straight after replaceChildren; a theme rendering later would hand plugins an empty element
    it('has the theme’s output in place by the time a rendered hook runs', async () => {
      const seen: (string | undefined)[] = []

      await boot(
        '#/article/first',
        context =>
          void context.onRendered(({ element }) => {
            seen.push(element.querySelector('.bbg-content h1')?.textContent ?? undefined)
          }),
      )

      expect(seen).toEqual(['Heading'])
    })

    it('hands a hook the view on screen after every navigation, the same element while the kind stays', async () => {
      const seen: [string, Element][] = []

      await boot(
        '#/article/first',
        context => void context.onRendered(({ element, route }) => void seen.push([route.type, element])),
      )
      await visit('#/article/second')
      await visit('#/page/about')

      expect(seen.map(([type]) => type)).toEqual(['article', 'article', 'page'])
      expect(seen[1]?.[1]).toBe(seen[0]?.[1])
      expect(seen[2]?.[1]).not.toBe(seen[1]?.[1])
    })

    it('puts a page’s content where plugins find an article’s', async () => {
      await boot('#/page/about')

      expect(outlet().querySelector('bbg-page-view .bbg-content')?.textContent).toContain('About body.')
    })

    it('draws an action a plugin offers in the bar, and runs it when pressed', async () => {
      let pressed = 0

      await boot(
        '',
        context => void context.registerAction({ label: 'Probe', icon: '<svg></svg>', run: () => void (pressed += 1) }),
      )
      const probe = [...outlet().querySelectorAll('bbg-nav button')].find(
        button => button.textContent?.trim() === 'Probe',
      )
      click(probe as Element)

      expect(pressed).toBe(1)
    })

    it('leaves what a plugin put into the view where it is while the view stays', async () => {
      const mark = document.createElement('aside')
      let placed = false

      // Placed once only, so a theme that redraws the whole view is caught taking it out
      await boot(
        '#/article/first',
        context =>
          void context.onRendered(({ element }) => {
            if (!placed) element.prepend(mark)
            placed = true
          }),
      )
      await visit('#/article/second')

      expect(mark.isConnected).toBe(true)
      expect(outlet().querySelector('bbg-article-view .bbg-content')?.textContent).toContain('Second body.')
    })
  })

  describe('light DOM', () => {
    // Plugins walk the rendered DOM; a shadow root would silently hide it from all of them
    it('leaves rendered content reachable from the document', async () => {
      await boot('#/article/first')

      const article = document.querySelector('bbg-article-view')
      expect(article?.shadowRoot ?? null).toBeNull()
      expect(document.querySelector('.bbg-content h1')).not.toBeNull()
    })
  })
}
