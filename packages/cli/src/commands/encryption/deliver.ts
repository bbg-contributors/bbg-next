import { writeFile } from 'node:fs/promises'
import process from 'node:process'
import { style } from '../../terminal/report.ts'

export const print = {
  type: Boolean,
  description: 'Print the result instead of rewriting the file',
  default: false,
} as const

export async function deliver(file: string, text: string, printed: boolean, done: string): Promise<void> {
  if (printed) {
    process.stdout.write(text)

    return
  }

  await writeFile(file, text)
  process.stdout.write(`${style.green(done)} ${file}\n`)
}
