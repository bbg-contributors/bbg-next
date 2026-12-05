// Node and browsers both carry WebCrypto and the text codecs as globals. Declared only as far as they are used here, since core takes neither environment's types
interface AesGcm {
  readonly name: 'AES-GCM'
  readonly iv: Uint8Array
}
declare const crypto: {
  readonly getRandomValues: <T extends Uint8Array>(array: T) => T
  readonly subtle: {
    readonly importKey: (
      format: 'raw',
      key: Uint8Array,
      algorithm: 'PBKDF2',
      extractable: false,
      usages: ['deriveKey'],
    ) => Promise<object>
    readonly deriveKey: (
      algorithm: { name: 'PBKDF2'; salt: Uint8Array; iterations: number; hash: 'SHA-256' },
      base: object,
      derived: { name: 'AES-GCM'; length: 256 },
      extractable: false,
      usages: ['encrypt' | 'decrypt'],
    ) => Promise<object>
    readonly encrypt: (algorithm: AesGcm, key: object, data: Uint8Array) => Promise<ArrayBuffer>
    readonly decrypt: (algorithm: AesGcm, key: object, data: Uint8Array) => Promise<ArrayBuffer>
  }
}
declare const TextEncoder: new () => { encode: (text: string) => Uint8Array }
declare const TextDecoder: new () => { decode: (bytes: ArrayBuffer) => string }

/** The element an encrypted block renders as, and so the name of the fence that holds one */
export const encryptedElement = 'bbg-encrypted'

const version = 'v1'
// OWASP's floor for PBKDF2-HMAC-SHA256 as of 2023. A payload records its own count, so raising this strands nothing
const iterations = 600_000

const whitespace = /\s+/g
const hexBytes = /^(?:[\da-f]{2})+$/
const byte = /../g

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('')
}

function fromHex(hex: string): Uint8Array | null {
  if (!hexBytes.test(hex)) return null

  return Uint8Array.from(hex.match(byte) ?? [], pair => Number.parseInt(pair, 16))
}

async function deriveKey(
  password: string,
  salt: Uint8Array,
  count: number,
  usage: 'encrypt' | 'decrypt',
): Promise<object> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])

  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: count, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage],
  )
}

const wrapPoint = /.{64}(?=.)/g

/** A fenced block holding `text` behind `password`, ready to go into a document. Its payload is `v1.<iterations>.<salt>.<iv>.<ciphertext>`, the last three in hex */
export async function encryptBlock(text: string, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(password, salt, iterations, 'encrypt')
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text))
  const payload = [version, String(iterations), toHex(salt), toHex(iv), toHex(new Uint8Array(sealed))].join('.')

  return `\`\`\`${encryptedElement}\n${payload.replace(wrapPoint, '$&\n')}\n\`\`\`\n`
}

/** `null` for a wrong password, which AES-GCM's tag gives away; a payload that is none at all throws. Whitespace is ignored, so a block may wrap it */
export async function decrypt(payload: string, password: string): Promise<string | null> {
  const [tag, count, ...hex] = payload.replace(whitespace, '').split('.')
  const [salt, iv, sealed] = hex.map(fromHex)
  const rounds = Number(count)

  if (tag !== version || hex.length !== 3 || !Number.isSafeInteger(rounds) || rounds < 1 || !salt || !iv || !sealed) {
    throw new Error('Not an encrypted block this version of bbg-next can read')
  }

  const key = await deriveKey(password, salt, rounds, 'decrypt')
  let opened: ArrayBuffer
  try {
    opened = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, sealed)
  } catch {
    return null
  }

  return new TextDecoder().decode(opened)
}
