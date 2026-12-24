import process from 'node:process'
import { createNodeHost } from '@bbg-next/adapter/node'
import { articlesDir, manifestPath, pagesDir, parseSiteSettings, stringifyFrontMatter } from '@bbg-next/core'
import { command, Types } from 'clerc'
import { defaultTheme, knownThemes } from '../assets/catalog.ts'
import { syncSite } from '../sync.ts'
import { reportDiagnostics, style } from '../terminal/report.ts'
import { dir, resolveSiteDir } from './flags.ts'

const sampleArticle = `Welcome to bbg-next.

This file is the source of truth: its front matter carries the metadata, and \`data/site.json\` is regenerated from it. Edit or delete this file; \`bbg-next preview\` picks up the change and reloads the browser.

There is no build step. What sits in this directory is exactly what you deploy.
`

const samplePage = `Say something about yourself here.
`

export const init = command('init [dir]', {
  description: 'Scaffold a new bbg-next site',
  flags: {
    title: { type: String, description: 'Site title', default: 'A new blog' },
    lang: { type: String, description: 'BCP-47 language tag', default: 'zh-CN' },
    router: { type: Types.Enum('hash', 'path'), description: 'Routing mode', default: 'hash' },
    base: { type: String, description: 'Path prefix the site is served under', default: '/' },
    // Not an enum: a theme can be copied in afterwards with `theme add`.
    theme: {
      type: String,
      description: `Theme to scaffold with (built in: ${knownThemes.join(', ')})`,
      default: defaultTheme,
    },
    force: { type: Boolean, description: 'Overwrite an existing site', default: false },
    dir,
  },
  run: async ({ args, flags }) => {
    const targetDir = resolveSiteDir(flags, args)
    const { base, force, lang, router, theme, title } = flags

    const { root, vfs } = createNodeHost(targetDir)

    if (!force && (await vfs.exists(manifestPath))) {
      throw new Error(`${root} already contains a bbg-next site. Pass --force to overwrite it.`)
    }

    const site = parseSiteSettings({
      title,
      lang,
      description: 'Hello, World!',
      footer: `©${new Date().getFullYear()} ${title}`,
      theme,
      router: { mode: router, base },
    })

    const now = new Date().toISOString()
    await vfs.writeFile(
      `${articlesDir}/hello.md`,
      stringifyFrontMatter({ title: 'Hello, world', tags: ['bbg-next'], created: now, updated: now }, sampleArticle),
    )
    await vfs.writeFile(`${pagesDir}/about.md`, stringifyFrontMatter({ title: 'About', updated: now }, samplePage))

    const { diagnostics } = await syncSite({ vfs, site, includeDrafts: false, force })
    reportDiagnostics(diagnostics)

    process.stdout.write(`${style.green('created')} ${root}\n  ${style.dim('next:')} bbg-next preview ${targetDir}\n`)
  },
})
