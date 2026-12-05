import type { InstalledPlugin } from './installed.ts'
import type { Diagnostic, PluginIndexEntry, PluginMeta } from '@bbg-next/core'
import { builtinPlugins, defaultExtensions, pluginConfigPath, pluginMetaPath } from '@bbg-next/core'
import semver from 'semver'

type Reject = (name: string, message: string, file?: string) => void

function checkDependencies(meta: PluginMeta, versions: ReadonlyMap<string, string>, reject: Reject): void {
  for (const [dependency, range] of Object.entries(meta.dependencies)) {
    const version = versions.get(dependency) ?? builtinPlugins[dependency]
    if (version === undefined) {
      reject(meta.name, `Needs plugin ${JSON.stringify(dependency)}, which is not installed`)
      continue
    }
    // validRange first: satisfies() throws on a range it cannot parse
    if (semver.validRange(range) === null || !semver.satisfies(version, range)) {
      reject(meta.name, `Needs ${dependency}@${range}, but ${dependency}@${version} is installed`)
    }
  }
}

function collectRejectedPlugins(installed: readonly InstalledPlugin[], diagnostics: Diagnostic[]): Set<string> {
  const versions = new Map(installed.map(({ meta }) => [meta.name, meta.version]))
  const rejected = new Set<string>()
  const reject: Reject = (name, message, file = pluginMetaPath(name)) => {
    diagnostics.push({ level: 'error', file, message })
    rejected.add(name)
  }

  for (const { meta, options } of installed) {
    const missing = meta.requiredOptions.filter(key => options[key] === undefined)
    if (missing.length > 0) {
      reject(meta.name, `Plugin ${meta.name} needs these options: ${missing.join(', ')}`, pluginConfigPath(meta.name))
    }
    checkDependencies(meta, versions, reject)
  }

  // Must settle before the cycle check, or a plugin blocked by a rejected one looks like a cycle
  for (let spreading = true; spreading;) {
    spreading = false
    for (const { meta } of installed) {
      if (rejected.has(meta.name)) continue

      const broken = Object.keys(meta.dependencies).find(name => rejected.has(name))
      if (broken !== undefined) {
        reject(meta.name, `Depends on ${broken}, which was rejected`)
        spreading = true
      }
    }
  }

  return rejected
}

function sortByDependencies(
  installed: readonly InstalledPlugin[],
  rejected: ReadonlySet<string>,
  diagnostics: Diagnostic[],
): readonly PluginIndexEntry[] {
  const ordered: PluginIndexEntry[] = []
  const placed = new Set(Object.keys(builtinPlugins))
  let pending = installed.filter(({ meta }) => !rejected.has(meta.name))

  while (pending.length > 0) {
    const ready = pending.filter(({ meta }) => Object.keys(meta.dependencies).every(name => placed.has(name)))
    if (ready.length === 0) {
      const names = pending.map(({ meta }) => meta.name)
      for (const name of names) {
        diagnostics.push({
          level: 'error',
          file: pluginMetaPath(name),
          message: `Dependency cycle between: ${names.join(', ')}`,
        })
      }
      break
    }

    for (const { meta, hasConfig } of ready) {
      placed.add(meta.name)
      ordered.push({
        name: meta.name,
        version: meta.version,
        extensions: meta.extensions,
        dependencies: meta.dependencies,
        hasConfig,
      })
    }
    pending = pending.filter(({ meta }) => !placed.has(meta.name))
  }

  return ordered
}

function checkExtensionClaims(ordered: readonly PluginIndexEntry[], diagnostics: Diagnostic[]): void {
  const claimed = new Map(defaultExtensions.map(extension => [extension, 'the built-in markdown renderer']))
  for (const entry of ordered) {
    for (const extension of entry.extensions) {
      const owner = claimed.get(extension)
      if (owner === undefined) {
        claimed.set(extension, entry.name)
        continue
      }
      diagnostics.push({
        level: 'error',
        file: pluginMetaPath(entry.name),
        message: `Claims ".${extension}", which is already rendered by ${owner}`,
      })
    }
  }
}

/** Dependencies first, and within that the order the site declared: plugins layer in that order */
export function resolvePluginOrder(
  installed: readonly InstalledPlugin[],
  diagnostics: Diagnostic[],
): readonly PluginIndexEntry[] {
  const rejected = collectRejectedPlugins(installed, diagnostics)
  const ordered = sortByDependencies(installed, rejected, diagnostics)
  checkExtensionClaims(ordered, diagnostics)

  return ordered
}
