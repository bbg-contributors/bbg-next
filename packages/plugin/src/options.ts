type Options = Readonly<Record<string, unknown>>

export function readString(options: Options, key: string, fallback: string): string {
  const value = options[key]

  return typeof value === 'string' ? value : fallback
}

export function readStrings(options: Options, key: string, fallback: readonly string[]): readonly string[] {
  const value = options[key]
  if (!Array.isArray(value)) return fallback

  return value.every(item => typeof item === 'string') ? value : fallback
}
