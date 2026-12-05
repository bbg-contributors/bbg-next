import type { Manifest, PluginIndexEntry, SiteSettings } from '@bbg-next/core'
import { vi } from 'vitest'

const origin = 'http://localhost:3000'

const manifest: Manifest = {
  schemaVersion: 1,
  site: {
    title: '我的博客',
    description: 'A test blog',
    lang: 'zh-CN',
    footer: '© 2026 **me**',
    theme: 'default-theme',
    articlesPerPage: 2,
    router: { mode: 'hash', base: '/' },
    url: '',
    atom: false,
    sitemap: false,
    plugins: [],
  },
  theme: { name: 'default-theme', version: '1.0.0', hasConfig: false },
  plugins: [],
  articles: [
    {
      slug: 'first',
      file: 'first.md',
      title: '第一篇文章',
      tags: ['随笔'],
      created: 3,
      updated: 3,
      pinned: false,
      excerpt: 'Excerpt one',
      comments: true,
    },
    {
      slug: 'second',
      file: 'second.md',
      title: 'Second',
      tags: [],
      created: 2,
      updated: 2,
      pinned: false,
      excerpt: 'Excerpt two',
      comments: true,
    },
    {
      slug: 'third',
      file: 'third.md',
      title: 'Third',
      tags: [],
      created: 1,
      updated: 1,
      pinned: false,
      excerpt: 'Excerpt three',
      comments: true,
    },
  ],
  hidden: [
    {
      slug: 'secret',
      file: 'secret.md',
      title: '神秘的文章',
      tags: [],
      created: 1,
      updated: 1,
      pinned: false,
      excerpt: 'Shh',
      comments: true,
    },
  ],
  // comments off, unlike every article
  pages: [
    {
      slug: 'about',
      file: 'about.md',
      title: 'About',
      updated: 1,
      showInNav: true,
      navLabel: 'About',
      comments: false,
    },
  ],
}

// `## Locked` and a relative image, behind `hunter2`
const locked =
  'v1.600000.1627e12601128af4975cd39209bd914f.5762abe80772e8593cf299d7.46e357c11a4ed7f9b8d4e5272c3817ed62674b32bbc5a03f77e2aa927f798bfde20935531f733b624b5f786e38b4abb224c2'

const files: Readonly<Record<string, string>> = {
  '/data/articles/first.md': '---\ntitle: 第一篇文章\n---\n\n# Heading\n\nBody with ![pic](pic.png)\n',
  '/data/articles/second.md': '---\ntitle: Second\n---\n\nSecond body.\n',
  '/data/articles/third.md': '---\ntitle: Third\n---\n\nThird body.\n',
  '/data/articles/secret.md': '---\ntitle: 神秘的文章\n---\n\nOnly by direct link.\n',
  '/data/pages/about.md': `---\ntitle: About\n---\n\nAbout body.\n\n\`\`\`bbg-encrypted\n${locked}\n\`\`\`\n`,
}

/** Serves the fixture site, with `override` merged into its manifest and `extra` beside its files */
export function stubFetch(override: Partial<Manifest> = {}, extra: Readonly<Record<string, string>> = {}): void {
  const served: Readonly<Record<string, string>> = {
    ...files,
    ...extra,
    '/data/site.json': JSON.stringify({ ...manifest, ...override }),
  }

  vi.stubGlobal('fetch', async (input: string | URL) => {
    const body = served[new URL(String(input), origin).pathname]

    return body === undefined ? new Response('not found', { status: 404 }) : new Response(body, { status: 200 })
  })
}

const probePlugin: PluginIndexEntry = {
  name: 'probe',
  version: '1.0.0',
  extensions: [],
  dependencies: {},
  hasConfig: false,
}

/** The fixture site with one plugin enabled, for tests that need the runtime to load one, and its theme configured with `themeOptions` if given */
export function stubFetchWithProbe(
  site: Partial<SiteSettings> = {},
  themeOptions?: Readonly<Record<string, unknown>>,
): void {
  stubFetch(
    {
      plugins: [probePlugin],
      site: { ...manifest.site, ...site, plugins: [probePlugin.name] },
      theme: { ...manifest.theme, hasConfig: themeOptions !== undefined },
    },
    themeOptions === undefined ? {} : { '/data/themes/default-theme.json': JSON.stringify(themeOptions) },
  )
}

/** Navigation is fire-and-forget and awaits a fetch, so draining microtasks is not enough */
export async function flush(): Promise<void> {
  for (let i = 0; i < 6; i += 1) {
    await new Promise(resolve => {
      setTimeout(resolve, 0)
    })
  }
}

export function outlet(): HTMLElement {
  const element = document.querySelector('bbg-outlet')
  if (element === null) throw new Error('no outlet')

  return element as HTMLElement
}

export const tagHref = `#/tag/${encodeURIComponent('随笔')}`

export function click(anchor: Element): void {
  anchor.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true }))
}

/** Back or forward to `hash`, as the browser reports it */
export async function visit(hash: string): Promise<void> {
  location.hash = hash
  dispatchEvent(new PopStateEvent('popstate', { state: null }))
  await flush()
}
