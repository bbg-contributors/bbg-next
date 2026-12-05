export type Json = Readonly<Record<string, unknown>>

export function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function text(from: Json, key: string, fallback = ''): string {
  const value = from[key]

  return typeof value === 'string' ? value : fallback
}

export function flag(from: Json, key: string, fallback: boolean): boolean {
  const value = from[key]

  return typeof value === 'boolean' ? value : fallback
}

export function group(from: Json, key: string): Json {
  const value = from[key]

  return isObject(value) ? value : {}
}

export function list(from: Json, key: string): readonly Json[] {
  const value = from[key]

  return Array.isArray(value) ? value.filter(isObject) : []
}

export function strings(from: Json, key: string): readonly string[] {
  const value = from[key]

  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && item.trim() !== '')
    : []
}

export function json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`
}
