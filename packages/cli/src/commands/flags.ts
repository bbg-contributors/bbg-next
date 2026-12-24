import type { Vfs } from '@bbg-next/core'
import { access } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { isValidSlug, manifestPath } from '@bbg-next/core'

export const drafts = { type: Boolean, description: 'Include drafts', default: false } as const

export const dir = { type: String, description: 'Site directory' } as const

export function resolveSiteDir(
  flags: { readonly dir: string | undefined },
  args: { readonly dir?: string | undefined },
): string {
  return flags.dir ?? args.dir ?? '.'
}

async function isSiteDirectory(path: string): Promise<boolean> {
  try {
    await access(join(resolve(path), manifestPath))

    return true
  } catch {
    return false
  }
}

export async function rejectSiteArgument(
  vfs: Vfs,
  name: string,
  kind: 'plugin' | 'theme',
  subcommand: 'remove' | 'use',
): Promise<void> {
  if ((!isValidSlug(name) || !(await vfs.exists(manifestPath))) && (await isSiteDirectory(name))) {
    throw new Error(
      `${resolve(name)} is a bbg-next site, not a ${kind} name. Did you omit the ${kind} name? Try \`bbg-next ${kind} ${subcommand} <name> --dir ${name}\`.`,
    )
  }
}
