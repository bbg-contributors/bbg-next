import type { RenderContext } from '@bbg-next/core'

interface Shown {
  readonly title: string
  /** What the document on screen was rendered against, for markdown that turns up in it later */
  readonly context: RenderContext
}

/** A theme's view, and the model to hand it */
export interface Found extends Shown {
  readonly tag: string
  readonly model: unknown
  readonly comments: boolean
}

/** The runtime's own not-found view, which holds nothing for plugins to work on */
export interface Missing extends Shown {
  readonly tag: null
  readonly message: string
}

export type Rendered = Found | Missing

/** A property, not an attribute: an attribute would stringify the model */
export function setModel(element: HTMLElement, model: unknown): void {
  Object.assign(element, { model })
}

export function mount(tag: string, model: unknown): HTMLElement {
  const element = document.createElement(tag)
  setModel(element, model)

  return element
}

/** Puts `rendered` into `view`. The element already there stays if it is of the same kind, handed the new model, so the theme changes only what differs */
export function place(view: HTMLElement, rendered: Rendered): HTMLElement {
  const current = view.firstElementChild
  const kept = current instanceof HTMLElement && current.localName === (rendered.tag ?? 'div') ? current : null

  if (rendered.tag === null) {
    const element = kept ?? document.createElement('div')
    element.className = 'bbg-not-found'
    if (element.textContent !== rendered.message) element.textContent = rendered.message
    if (kept === null) view.replaceChildren(element)

    return element
  }

  if (kept !== null) {
    setModel(kept, rendered.model)

    return kept
  }

  const element = mount(rendered.tag, rendered.model)
  view.replaceChildren(element)

  return element
}
