import type { AskPassword } from '../../src/terminal/prompt.ts'
import type { Diagnostic, Manifest, SiteSettings, Vfs } from '@bbg-next/core'
import { writeSite } from '@bbg-next/core'
import { createMemoryVfs } from '@bbg-next/core/testing'
import { expect } from 'vitest'
import { migrateSite } from '../../src/migrate/migrate.ts'

export function oldSite(index: Readonly<Record<string, unknown>>, files: Readonly<Record<string, string>> = {}): Vfs {
  return createMemoryVfs({ 'data/index.json': JSON.stringify(index), ...files })
}

export function article(file: string, extra: Readonly<Record<string, unknown>> = {}): Record<string, unknown> {
  return {
    文章标题: file,
    文件名: file,
    标签: [],
    摘要: '',
    是否置顶: false,
    是否隐藏: false,
    启用评论: true,
    ...extra,
  }
}

export function page(file: string, extra: Readonly<Record<string, unknown>> = {}): Record<string, unknown> {
  return {
    页面标题: file,
    是否显示在菜单中: true,
    '若显示在菜单中，则在菜单中显示为': '',
    文件名: file,
    启用评论: false,
    ...extra,
  }
}

/** Gives each question the next answer, then runs out as a pipe would */
export function answering(...answers: string[]): { readonly ask: AskPassword; readonly asked: string[] } {
  const asked: string[] = []

  return {
    asked,
    ask: async question => {
      asked.push(question)

      return answers.shift() ?? null
    },
  }
}

export async function migrate(
  vfs: Vfs,
  ask: AskPassword = answering().ask,
): Promise<{ site: SiteSettings; messages: string[]; diagnostics: readonly Diagnostic[] }> {
  const { site, diagnostics } = await migrateSite(vfs, ask)

  return { site, diagnostics, messages: diagnostics.map(diagnostic => `${diagnostic.file}: ${diagnostic.message}`) }
}

/** What bbg-next makes of the migrated site, which it must be able to read in full */
export async function manifestOf(vfs: Vfs, site: SiteSettings): Promise<Manifest> {
  const theme = { name: 'default-theme', version: '1.0.0', hasConfig: false }
  const { diagnostics, manifest } = await writeSite(vfs, { site, includeDrafts: false, theme, plugins: [] })
  expect(diagnostics.filter(diagnostic => diagnostic.level === 'error')).toEqual([])

  return JSON.parse(manifest) as Manifest
}
