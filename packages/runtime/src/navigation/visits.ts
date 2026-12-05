export interface Visits {
  /** The state for a new entry, remembering where the one on screen was left */
  readonly next: () => { readonly entry: string }
  /** Takes up the entry `state` names, marking one the runtime never made, and gives back where that entry was left */
  readonly resume: (state: unknown) => number | undefined
}

// The key the runtime gave a history entry, or `null` for one it never made, like an address-bar edit
function entryOf(state: unknown): string | null {
  return typeof state === 'object' && state !== null && 'entry' in state && typeof state.entry === 'string'
    ? state.entry
    : null
}

export function createVisits(): Visits {
  history.scrollRestoration = 'manual'

  const positions = new Map<string, number>()
  // Random per load: an entry's state outlives a reload, the positions do not
  const session = Math.random().toString(36).slice(2)
  let made = 0
  let current = ''

  const mark = (): string => (current = `${session}.${(made += 1)}`)
  const leave = (): void => {
    if (current !== '') positions.set(current, scrollY)
  }

  return {
    next: () => {
      leave()

      return { entry: mark() }
    },

    resume: state => {
      leave()

      // One the runtime never made is marked now, so coming back to it later finds its place too
      const known = entryOf(state)
      if (known === null) history.replaceState({ entry: mark() }, '')
      else current = known

      return positions.get(current)
    },
  }
}
