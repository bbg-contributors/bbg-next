import { readFile } from 'node:fs/promises'
import { decryptDocument } from '@bbg-next/core'
import { command } from 'clerc'
import { askPasswords } from '../../terminal/prompt.ts'
import { deliver, print } from './deliver.ts'

export const decrypt = command('decrypt <file>', {
  description: 'Open every encrypted block in a document',
  flags: { print },
  run: async ({ args, flags }) => {
    const { file } = args
    const source = await readFile(file, 'utf8')

    const [password = ''] = await askPasswords(['Password: '])
    const opened = await decryptDocument(source, password)
    if (opened === null) throw new Error('Wrong password')

    await deliver(file, opened, flags.print, 'decrypted')
  },
})
