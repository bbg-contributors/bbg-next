import { createMemoryTerminal } from 'clerc'
import { describe, expect, it } from 'vitest'
import pkg from '../package.json' with { type: 'json' }
import { buildCli } from '../src/cli.ts'

async function runCli(argv: readonly string[]): Promise<{
  readonly ok: boolean
  readonly exitCode: number
  readonly stdout: string
  readonly stderr: string
}> {
  const terminal = createMemoryTerminal({ isTTY: false })
  const result = await buildCli().run(argv, { terminal })

  return {
    ok: result.ok,
    exitCode: result.exitCode,
    stdout: terminal.stdoutText(),
    stderr: terminal.stderrText(),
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

  it('registers nested subcommands under theme and plugin while keeping [dir] on the parent', async () => {
    const themeHelp = await runCli(['theme', '--help'])
    expect(themeHelp.ok).toBe(true)
    expect(themeHelp.stdout).toContain('use')
    expect(themeHelp.stdout).toContain('add')
    expect(themeHelp.stdout).toContain('[dir]')

    const pluginHelp = await runCli(['plugin', '--help'])
    expect(pluginHelp.ok).toBe(true)
    expect(pluginHelp.stdout).toContain('add')
    expect(pluginHelp.stdout).toContain('remove')
    expect(pluginHelp.stdout).toContain('[dir]')

    const dirArg = await runCli(['theme', 'missing-site-dir'])
    expect(dirArg.ok).toBe(false)
    expect(dirArg.exitCode).toBe(1)
    expect(dirArg.stderr).toContain('bbg-next init')
  })

  it.each([
    [['sync', '--bogus']],
    [['init', '--router', 'history']],
    [['preview', '--port', '99999']],
    [['theme', 'use']],
  ])('rejects invalid CLI invocation %j with usage exit code 2', async argv => {
    const result = await runCli(argv)
    expect(result.ok).toBe(false)
    expect(result.exitCode).toBe(2)
  })
})
