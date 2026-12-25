import type { IconNode } from 'lucide'
import { createElement } from 'lucide'

export function element<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className !== undefined) node.className = className

  return node
}

export function icon(node: IconNode, className?: string): SVGElement {
  const svg = createElement(node, { 'aria-hidden': 'true' })
  if (className !== undefined) svg.classList.add(className)

  return svg
}

export function keycap(label: string): HTMLElement {
  const key = element('kbd')
  key.textContent = label

  return key
}
