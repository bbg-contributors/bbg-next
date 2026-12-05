import type { Diagnostic } from '@bbg-next/core'
import process from 'node:process'
import { styleText } from 'node:util'

export const style = {
  bold: (text: string) => styleText('bold', text, { stream: process.stderr }),
  dim: (text: string) => styleText('dim', text, { stream: process.stderr }),
  green: (text: string) => styleText('green', text, { stream: process.stderr }),
  red: (text: string) => styleText('red', text, { stream: process.stderr }),
  yellow: (text: string) => styleText('yellow', text, { stream: process.stderr }),
}

export function reportDiagnostics(diagnostics: readonly Diagnostic[]): void {
  for (const diagnostic of diagnostics) {
    const label = diagnostic.level === 'error' ? style.red('error') : style.yellow('warn')
    process.stderr.write(
      `  ${label} ${style.dim(diagnostic.file)}\n        ${diagnostic.message.replaceAll('\n', '\n        ')}\n`,
    )
  }
}
