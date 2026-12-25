import { fluidHover } from './fluidHover.ts'

export interface ListNavigation {
  /** Starts over from the first option, for a list just drawn */
  readonly reset: () => void
  readonly destroy: () => void
}

/** `↑`, `↓` and `Enter` in `input` drive the options in `list`, sharing one active option with mouse hover shown by `highlight` */
export function listNavigation(input: HTMLInputElement, list: HTMLElement, highlight: HTMLElement): ListNavigation {
  const hover = fluidHover(list, highlight)
  let active: HTMLElement | null = null

  function options(): HTMLElement[] {
    return [...list.querySelectorAll<HTMLElement>('[data-fluid-item]')]
  }

  function select(option: HTMLElement | null): void {
    if (option === active) return

    if (active !== null) {
      active.removeAttribute('data-active')
      active.setAttribute('aria-selected', 'false')
    }
    active = option
    if (option === null) {
      input.removeAttribute('aria-activedescendant')
      return
    }

    option.toggleAttribute('data-active', true)
    option.setAttribute('aria-selected', 'true')
    input.setAttribute('aria-activedescendant', option.id)
  }

  function move(step: 1 | -1): void {
    const all = options()
    const from = active === null ? (step === 1 ? -1 : 0) : all.indexOf(active)
    const next = all.at((from + step) % all.length)
    if (next === undefined) return

    select(next)
    next.scrollIntoView({ block: 'nearest' })
    hover.light(next)
  }

  function onKeyDown(event: KeyboardEvent): void {
    // The key that confirms a CJK candidate must not also open a result
    if (event.isComposing) return

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      move(event.key === 'ArrowDown' ? 1 : -1)
    } else if (event.key === 'Enter' && active !== null) {
      event.preventDefault()
      active.click()
    }
  }

  // Runs after the highlight's own listener, so what it lit becomes the active option
  function follow(): void {
    const lit = list.querySelector<HTMLElement>('[data-lit]')
    if (lit !== null) select(lit)
  }

  // The active option outlasts the mouse leaving, so the highlight stays on it
  function rest(event: PointerEvent): void {
    if (event.pointerType === 'mouse') hover.light(active)
  }

  input.addEventListener('keydown', onKeyDown)
  list.addEventListener('pointermove', follow)
  list.addEventListener('pointerleave', rest)

  return {
    reset() {
      const all = options()
      for (const [index, option] of all.entries()) option.id = `bbg-search-option-${index}`
      list.scrollTop = 0
      // Out first, so it snaps to the new list instead of sliding from the old one
      hover.light(null)
      select(all[0] ?? null)
      hover.light(active)
    },
    destroy() {
      hover.destroy()
      input.removeEventListener('keydown', onKeyDown)
      list.removeEventListener('pointermove', follow)
      list.removeEventListener('pointerleave', rest)
    },
  }
}
