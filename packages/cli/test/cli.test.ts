import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { createMemoryTerminal } from 'clerc'
import { afterEach, describe, expect, it, vi } from 'vitest'
import pkg from '../package.json' with { type: 'json' }
import { buildCli } from '../src/cli.ts'

let tempDirs: string[] = []

afterEach(async () => {
  vi.restoreAllMocks()
  await Promise.all(tempDirs.map(async dir => rm(dir, { recursive: true, force: true })))
  tempDirs = []
})

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix))
  tempDirs.push(dir)

  return dir
}

async function writeFiles(root: string, files: Readonly<Record<string, string>>): Promise<void> {
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), content)
  }
}

async function runCli(argv: readonly string[]): Promise<{
  readonly ok: boolean
  readonly exitCode: number
  readonly stdout: string
  readonly stderr: string
}> {
  const terminal = createMemoryTerminal({ isTTY: false })
  let writtenStdout = ''
  let writtenStderr = ''
  vi.spyOn(process.stdout, 'write').mockImplementation(chunk => {
    writtenStdout += String(chunk)

    return true
  })
  vi.spyOn(process.stderr, 'write').mockImplementation(chunk => {
    writtenStderr += String(chunk)

    return true
  })
  const result = await buildCli().run(argv, { terminal })

  return {
    ok: result.ok,
    exitCode: result.exitCode,
    stdout: terminal.stdoutText() + writtenStdout,
    stderr: terminal.stderrText() + writtenStderr,
  }
}

describe('cli', () => {
  it('shows all top-level commands and version', async () => {
    const help = await runCli(['--help'])
    expect(help.ok).toBe(true)
    expect(help.exitCode).toBe(0)
    for (const name of ['init', 'migrate', 'sync', 'preview', 'theme', 'plugin', 'encrypt', 'decrypt', 'completions']) {
      expect(help.stdout).toContain(name)
    }

    const version = await runCli(['--version'])
    expect(version.ok).toBe(true)
    expect(version.exitCode).toBe(0)
    expect(version.stdout).toContain(pkg.version)
  })

  it('registers nested subcommands under theme and plugin', async () => {
    const themeHelp = await runCli(['theme', '--help'])
    expect(themeHelp.ok).toBe(true)
    expect(themeHelp.stdout).toContain('use')
    expect(themeHelp.stdout).toContain('add')
    expect(themeHelp.stdout).toContain('[dir]')
    expect(themeHelp.stdout).toContain('--dir')

    const pluginBare = await runCli(['plugin'])
    const pluginHelp = await runCli(['plugin', '--help'])
    for (const result of [pluginBare, pluginHelp]) {
      expect(result.ok).toBe(true)
      expect(result.exitCode).toBe(0)
      expect(result.stdout).toContain('list')
      expect(result.stdout).toContain('add')
      expect(result.stdout).toContain('remove')
      expect(result.stdout).not.toContain('[dir]')
    }

    const dirArg = await runCli(['theme', 'missing-site-dir'])
    expect(dirArg.ok).toBe(false)
    expect(dirArg.exitCode).toBe(1)
    expect(dirArg.stderr).toContain('bbg-next init')
  })

  it('lists built-in plugins outside a site and marks installed ones inside a site', async () => {
    const outside = await runCli(['plugin', 'list'])
    expect(outside.ok).toBe(true)
    expect(outside.exitCode).toBe(0)
    for (const name of ['announcement', 'highlight', 'math', 'waline']) {
      expect(outside.stdout).toContain(name)
    }

    const site = await makeTempDir('bbg-next-site-')
    const pluginBuild = await makeTempDir('bbg-next-plugin-')
    await writeFiles(pluginBuild, {
      'index.js': '',
      'plugin.json': JSON.stringify({ name: 'demo', version: '1.2.3', configurable: false }),
    })

    expect((await runCli(['init', '--dir', site])).ok).toBe(true)
    expect((await runCli(['plugin', 'add', pluginBuild, '--dir', site])).ok).toBe(true)

    for (const argv of [
      ['plugin', 'list', site],
      ['plugin', 'list', '--dir', site],
    ]) {
      const listed = await runCli(argv)
      expect(listed.ok).toBe(true)
      expect(listed.stdout).toContain('announcement')
      expect(listed.stdout).toMatch(/\*\s+demo\s+v1\.2\.3/)
    }
  })

  it('prefers --dir over positional [dir]', async () => {
    const site = await makeTempDir('bbg-next-site-')
    const nonSite = await makeTempDir('bbg-next-empty-')
    const pluginBuild = await makeTempDir('bbg-next-plugin-')
    await writeFiles(pluginBuild, {
      'index.js': '',
      'plugin.json': JSON.stringify({ name: 'demo', version: '0.1.0', configurable: false }),
    })

    expect((await runCli(['init', nonSite, '--dir', site])).ok).toBe(true)
    expect((await runCli(['plugin', 'add', pluginBuild, nonSite, '--dir', site])).ok).toBe(true)
    expect((await runCli(['sync', nonSite, '--dir', site])).ok).toBe(true)

    const manifest = JSON.parse(await readFile(join(site, 'data/site.json'), 'utf8')) as {
      site: { plugins: string[] }
    }
    expect(manifest.site.plugins).toContain('demo')
    await expect(access(join(nonSite, 'data/site.json'))).rejects.toThrow()
  })

  it('reports when a bbg-next site directory is passed where a plugin or theme argument is expected', async () => {
    const site = await makeTempDir('bbg-next-site-')
    expect((await runCli(['init', '--dir', site])).ok).toBe(true)

    for (const argv of [
      ['plugin', 'add', site],
      ['theme', 'add', site],
      ['plugin', 'remove', site],
      ['theme', 'use', site],
    ]) {
      const result = await runCli(argv)
      expect(result.ok).toBe(false)
      expect(result.exitCode).toBe(1)
      expect(result.stderr).toContain('is a bbg-next site')
      expect(result.stderr).not.toContain('No data/site.json here')
    }

    await expect(access('bbg')).rejects.toThrow()
    await expect(access('data')).rejects.toThrow()
  })

  it.each([
    [['sync', '--bogus']],
    [['init', '--router', 'history']],
    [['preview', '--port', '99999']],
    [['theme', 'use']],
    [['plugin', 'add', '--dir', 'some-site']],
  ])('rejects invalid CLI invocation %j with usage exit code 2', async argv => {
    const result = await runCli(argv)
    expect(result.ok).toBe(false)
    expect(result.exitCode).toBe(2)
  })
})
