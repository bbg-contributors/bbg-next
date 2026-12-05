import { readFile } from 'node:fs/promises'
import { encryptDocument } from '@bbg-next/core'
import { command } from 'clerc'
import { askPasswords } from '../../terminal/prompt.ts'
import { deliver, print } from './deliver.ts'

export const encrypt = command('encrypt <file>', {
  description: 'Put a document behind a password: its body, or all of it when it has no front matter',
  flags: { print },
  run: async ({ args, flags }) => {
    const { file } = args
    const source = await readFile(file, 'utf8')

    const [password = '', again] = await askPasswords(['Password: ', 'Again: '])
    if (password === '') throw new Error('The password cannot be empty')
    if (password !== again) throw new Error('The two passwords differ')

    await deliver(file, await encryptDocument(source, password), flags.print, 'encrypted')
  },
})
