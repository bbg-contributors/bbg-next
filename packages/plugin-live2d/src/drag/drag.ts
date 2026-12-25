const dragAttribute = 'data-bbg-live2d-drag'
const draggingAttribute = 'data-dragging'
const bottomProperty = '--bbg-waifu-bottom'
const positionKey = 'bbg-live2d-position'
const dragThresholdPx = 4

interface Position {
  readonly left: number
  readonly bottom: number
}

function parsePx(value: string): number {
  const parsed = Number.parseFloat(value)

  return Number.isNaN(parsed) ? 0 : parsed
}

function readPosition(waifu: HTMLElement): Position {
  const inlineLeft = waifu.style.left
  const inlineBottom = waifu.style.getPropertyValue(bottomProperty)
  const computed = inlineLeft !== '' && inlineBottom !== '' ? undefined : getComputedStyle(waifu)

  return {
    left: parsePx(inlineLeft !== '' ? inlineLeft : (computed?.left ?? '')),
    bottom: parsePx(inlineBottom !== '' ? inlineBottom : (computed?.bottom ?? '')),
  }
}

function readStoredPosition(): Position | undefined {
  try {
    const raw = localStorage.getItem(positionKey)
    if (raw === null) return undefined

    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || !('left' in parsed) || !('bottom' in parsed)) return undefined

    const { left, bottom } = parsed
    if (typeof left !== 'number' || typeof bottom !== 'number' || !Number.isFinite(left) || !Number.isFinite(bottom)) {
      return undefined
    }

    return { left, bottom }
  } catch {
    return undefined
  }
}

function savePosition(position: Position): void {
  try {
    localStorage.setItem(positionKey, JSON.stringify(position))
  } catch {
    // Storage refused or full: position holds for this page only
  }
}

interface DragBounds {
  readonly maxLeft: number
  readonly maxBottom: number
}

function readBounds(waifu: HTMLElement): DragBounds {
  const viewportWidth = document.documentElement.clientWidth || window.innerWidth
  const viewportHeight = document.documentElement.clientHeight || window.innerHeight

  return {
    maxLeft: Math.max(0, viewportWidth - waifu.offsetWidth),
    maxBottom: Math.max(0, viewportHeight - waifu.offsetHeight),
  }
}

function place(waifu: HTMLElement, left: number, bottom: number, bounds: DragBounds): void {
  const clampedLeft = Math.min(Math.max(0, left), bounds.maxLeft)
  const clampedBottom = Math.min(Math.max(0, bottom), bounds.maxBottom)

  waifu.style.left = `${clampedLeft}px`
  waifu.style.setProperty(bottomProperty, `${clampedBottom}px`)
}

// A drag should not trigger the trailing click reaction on the model
function suppressNextClick(signal: AbortSignal): void {
  let timer: ReturnType<typeof setTimeout> | undefined
  const block = (event: MouseEvent): void => {
    clearTimeout(timer)
    event.stopImmediatePropagation()
    event.preventDefault()
    window.removeEventListener('click', block, true)
  }

  timer = setTimeout(() => window.removeEventListener('click', block, true), 0)
  window.addEventListener('click', block, { capture: true, signal })
}

export function enableDrag(): () => void {
  const controller = new AbortController()
  let activeDrag: { readonly controller: AbortController; refresh: (next: DragBounds) => void } | undefined
  let pendingPosition = readStoredPosition()
  let observer: MutationObserver | undefined

  const restore = (waifu: HTMLElement, bounds?: DragBounds): void => {
    if (pendingPosition === undefined || waifu.offsetWidth === 0 || waifu.offsetHeight === 0) return

    place(waifu, pendingPosition.left, pendingPosition.bottom, bounds ?? readBounds(waifu))
    pendingPosition = undefined
  }

  const onPointerDown = (event: PointerEvent): void => {
    if (activeDrag !== undefined || event.button !== 0) return
    if (!(event.target instanceof HTMLElement) || event.target.id !== 'live2d') return

    const waifu = document.getElementById('waifu')
    if (waifu === null || !waifu.classList.contains('waifu-active') || !waifu.contains(event.target)) return

    restore(waifu)
    const { pointerId, clientX: startX, clientY: startY } = event
    const { left: startLeft, bottom: startBottom } = readPosition(waifu)
    let bounds = readBounds(waifu)
    const held = new AbortController()
    let dragging = false
    activeDrag = {
      controller: held,
      refresh: next => {
        bounds = next
      },
    }

    const finish = (suppressClick: boolean): void => {
      held.abort()
      activeDrag = undefined
      if (!dragging) return

      waifu.removeAttribute(draggingAttribute)
      savePosition(readPosition(waifu))
      if (suppressClick) suppressNextClick(controller.signal)
    }

    const onPointerEnd = (endEvent: PointerEvent): void => {
      if (endEvent.pointerId !== pointerId) return
      finish(endEvent.type === 'pointerup')
    }

    window.addEventListener(
      'pointermove',
      moveEvent => {
        if (moveEvent.pointerId !== pointerId) return

        const dx = moveEvent.clientX - startX
        const dy = moveEvent.clientY - startY
        if (!dragging) {
          if (Math.hypot(dx, dy) < dragThresholdPx) return
          dragging = true
          pendingPosition = undefined
          waifu.setAttribute(draggingAttribute, '')
        }

        moveEvent.preventDefault()
        place(waifu, startLeft + dx, startBottom - dy, bounds)
      },
      { signal: held.signal },
    )
    window.addEventListener('pointerup', onPointerEnd, { signal: held.signal })
    window.addEventListener('pointercancel', onPointerEnd, { signal: held.signal })
    window.addEventListener('blur', () => finish(false), { signal: held.signal })
  }

  const onResize = (): void => {
    const waifu = document.getElementById('waifu')
    if (waifu === null) return
    const isUndragged = waifu.style.left === '' && waifu.style.getPropertyValue(bottomProperty) === ''
    if (pendingPosition === undefined && activeDrag === undefined && isUndragged) return
    if (waifu.offsetWidth === 0 || waifu.offsetHeight === 0) return

    const bounds = readBounds(waifu)
    activeDrag?.refresh(bounds)
    if (pendingPosition !== undefined) {
      restore(waifu, bounds)
      return
    }
    if (isUndragged) return

    const { left, bottom } = readPosition(waifu)
    place(waifu, left, bottom, bounds)
  }

  if (pendingPosition !== undefined) {
    const existing = document.getElementById('waifu')
    if (existing !== null) {
      restore(existing)
    } else {
      // Wait for the widget to insert #waifu as a direct child of body
      observer = new MutationObserver(() => {
        const waifu = document.getElementById('waifu')
        if (waifu === null) return

        observer?.disconnect()
        observer = undefined
        restore(waifu)
      })
      observer.observe(document.body, { childList: true })
    }
  }

  document.body.setAttribute(dragAttribute, '')
  document.addEventListener('pointerdown', onPointerDown, { signal: controller.signal })
  window.addEventListener('resize', onResize, { signal: controller.signal })

  return () => {
    observer?.disconnect()
    observer = undefined
    activeDrag?.controller.abort()
    activeDrag = undefined
    controller.abort()
    document.getElementById('waifu')?.removeAttribute(draggingAttribute)
    document.body.removeAttribute(dragAttribute)
  }
}
