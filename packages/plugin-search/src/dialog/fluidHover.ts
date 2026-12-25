const item = '[data-fluid-item]'

interface Box {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

export interface FluidHover {
  /** Lights `node` from code, for the keyboard; `null` puts the highlight out */
  readonly light: (node: HTMLElement | null) => void
  readonly destroy: () => void
}

/** One `highlight` for a vertical list that glides to the `[data-fluid-item]` nearest the mouse, and a click in a gap goes to it */
export function fluidHover(container: HTMLElement, highlight: HTMLElement): FluidHover {
  let nodes: HTMLElement[] = []
  let boxes: (Box | null)[] = []
  let lit: HTMLElement | null = null
  let mouseInside = false
  let frame = 0
  const observed = new Set<HTMLElement>()
  const resize = new ResizeObserver(schedule)
  const mutation = new MutationObserver(schedule)

  function schedule(): void {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(measure)
  }

  function boxOf(node: HTMLElement): Box | null {
    return boxes[nodes.indexOf(node)] ?? null
  }

  function offsetWithin(element: HTMLElement): Box | null {
    if (!element.offsetParent) return null

    let x = 0
    let y = 0
    for (let node = element; node !== container; node = node.offsetParent as HTMLElement) {
      x += node.offsetLeft
      y += node.offsetTop
      const parent = node.offsetParent as HTMLElement
      if (parent !== container) {
        x += parent.clientLeft
        y += parent.clientTop
      }
    }

    return { x, y, width: element.offsetWidth, height: element.offsetHeight }
  }

  function measure(): void {
    cancelAnimationFrame(frame)
    // Drain queued DOM records when called synchronously right after a redraw
    mutation.takeRecords()
    const before = lit && boxOf(lit)
    nodes = [...container.querySelectorAll<HTMLElement>(item)]
    boxes = nodes.map(offsetWithin)
    const current = new Set(nodes)
    for (const node of observed) {
      if (!current.has(node)) {
        resize.unobserve(node)
        observed.delete(node)
      }
    }
    for (const node of nodes) {
      if (!observed.has(node)) {
        resize.observe(node)
        observed.add(node)
      }
    }
    if (lit === null) return

    const after = boxOf(lit)
    if (after === null) light(null)
    // A reflow snaps the highlight to where its item went rather than sliding it there
    else if (before === null || (['x', 'y', 'width', 'height'] as const).some(key => after[key] !== before[key]))
      place(after, true)
  }

  function localY(event: MouseEvent): number {
    const box = container.getBoundingClientRect()
    const scale = box.height / container.offsetHeight || 1

    return (event.clientY - box.top) / scale - container.clientTop + container.scrollTop
  }

  /** The item holding `y`, else the one whose middle is nearest it */
  function pick(y: number): HTMLElement | null {
    let nearest: HTMLElement | null = null
    let nearestDistance = Infinity
    for (const [index, node] of nodes.entries()) {
      const box = boxes[index]
      if (!box) continue

      const distance = Math.abs(y - box.y - box.height / 2)
      if (distance <= box.height / 2) return node
      if (distance < nearestDistance) {
        nearestDistance = distance
        nearest = node
      }
    }

    return nearest
  }

  function place(box: Box, instant: boolean): void {
    if (instant) highlight.toggleAttribute('data-instant', true)
    highlight.style.transform = `translate(${box.x}px, ${box.y}px)`
    highlight.style.width = `${box.width}px`
    highlight.style.height = `${box.height}px`
    if (instant) {
      // Commit the jump before transitions come back on
      highlight.getBoundingClientRect()
      highlight.removeAttribute('data-instant')
    }
  }

  function light(node: HTMLElement | null): void {
    if (node === lit) return
    // Lit from code straight after a redraw, before the observers have measured it
    if (node !== null && !nodes.includes(node)) measure()
    if (lit !== null) lit.removeAttribute('data-lit')
    lit = node
    const box = node && boxOf(node)
    if (node === null || box === null) {
      highlight.removeAttribute('data-visible')
      return
    }

    node.toggleAttribute('data-lit', true)
    // Entering, it fades in where it lands instead of sliding over from where it went out
    if (!highlight.hasAttribute('data-visible')) {
      place(box, true)
      highlight.toggleAttribute('data-visible', true)
    } else {
      place(box, false)
    }
  }

  function onMove(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return
    mouseInside = true
    light(pick(localY(event)))
  }

  function onLeave(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return
    mouseInside = false
    light(null)
  }

  function onClick(event: MouseEvent): void {
    if (!mouseInside || lit === null || (event.target as Element).closest(item) !== null) return
    lit.click()
  }

  container.addEventListener('pointermove', onMove)
  container.addEventListener('pointerleave', onLeave)
  container.addEventListener('click', onClick)
  resize.observe(container)
  mutation.observe(container, { childList: true, subtree: true })

  return {
    light,
    destroy() {
      cancelAnimationFrame(frame)
      resize.disconnect()
      mutation.disconnect()
      container.removeEventListener('pointermove', onMove)
      container.removeEventListener('pointerleave', onLeave)
      container.removeEventListener('click', onClick)
    },
  }
}
