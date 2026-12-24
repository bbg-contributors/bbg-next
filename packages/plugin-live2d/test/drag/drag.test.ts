// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableDrag } from '../../src/drag/drag.ts'

let waifu: HTMLElement
let canvas: HTMLElement
let stop: (() => void) | undefined

function mountWaifu(): void {
  document.body.innerHTML =
    '<div id="waifu" class="waifu-active"><div id="waifu-canvas"><canvas id="live2d"></canvas></div></div>'
  waifu = document.getElementById('waifu') as HTMLElement
  canvas = document.getElementById('live2d') as HTMLElement
  Object.defineProperty(waifu, 'offsetWidth', { configurable: true, value: 300 })
  Object.defineProperty(waifu, 'offsetHeight', { configurable: true, value: 300 })
  vi.stubGlobal('innerWidth', 1000)
  vi.stubGlobal('innerHeight', 800)
}

function drag(fromX: number, fromY: number, toX: number, toY: number): void {
  canvas.dispatchEvent(
    new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1, clientX: fromX, clientY: fromY }),
  )
  window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientX: toX, clientY: toY }))
  window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, clientX: toX, clientY: toY }))
}

beforeEach(() => {
  mountWaifu()
  stop = enableDrag()
})

afterEach(() => {
  stop?.()
  stop = undefined
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

describe('enableDrag', () => {
  it('moves #waifu via left and --bbg-waifu-bottom, toggles data-dragging past threshold, and clamps to the viewport', () => {
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1, clientX: 100, clientY: 600 }),
    )
    window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientX: 102, clientY: 598 }))

    expect(waifu.hasAttribute('data-dragging')).toBe(false)
    expect(waifu.style.left).toBe('')

    window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientX: 300, clientY: 400 }))

    expect(waifu.hasAttribute('data-dragging')).toBe(true)
    expect(waifu.style.left).toBe('200px')
    expect(waifu.style.getPropertyValue('--bbg-waifu-bottom')).toBe('200px')

    window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientX: 1500, clientY: -200 }))

    expect(waifu.style.left).toBe('700px')
    expect(waifu.style.getPropertyValue('--bbg-waifu-bottom')).toBe('500px')

    window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientX: -500, clientY: 1200 }))

    expect(waifu.style.left).toBe('0px')
    expect(waifu.style.getPropertyValue('--bbg-waifu-bottom')).toBe('0px')

    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, clientX: -500, clientY: 1200 }))

    expect(waifu.hasAttribute('data-dragging')).toBe(false)
  })

  it('clamps a dragged #waifu on resize and leaves an undragged one alone', () => {
    vi.stubGlobal('innerWidth', 600)
    vi.stubGlobal('innerHeight', 500)
    window.dispatchEvent(new Event('resize'))

    expect(waifu.style.left).toBe('')
    expect(waifu.style.getPropertyValue('--bbg-waifu-bottom')).toBe('')

    vi.stubGlobal('innerWidth', 1000)
    vi.stubGlobal('innerHeight', 800)
    drag(100, 600, 750, 150)

    expect(waifu.style.left).toBe('650px')
    expect(waifu.style.getPropertyValue('--bbg-waifu-bottom')).toBe('450px')

    vi.stubGlobal('innerWidth', 700)
    vi.stubGlobal('innerHeight', 600)
    window.dispatchEvent(new Event('resize'))

    expect(waifu.style.left).toBe('400px')
    expect(waifu.style.getPropertyValue('--bbg-waifu-bottom')).toBe('300px')

    Object.defineProperty(waifu, 'offsetWidth', { configurable: true, value: 0 })
    Object.defineProperty(waifu, 'offsetHeight', { configurable: true, value: 0 })
    vi.stubGlobal('innerWidth', 500)
    vi.stubGlobal('innerHeight', 400)
    window.dispatchEvent(new Event('resize'))

    expect(waifu.style.left).toBe('400px')
    expect(waifu.style.getPropertyValue('--bbg-waifu-bottom')).toBe('300px')
  })

  it('lets short clicks through and suppresses only the trailing click after a drag', () => {
    const clicks = vi.fn()
    window.addEventListener('click', clicks)

    drag(100, 600, 102, 599)
    canvas.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(clicks).toHaveBeenCalledTimes(1)

    drag(100, 600, 200, 500)
    canvas.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(clicks).toHaveBeenCalledTimes(1)

    canvas.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(clicks).toHaveBeenCalledTimes(2)

    window.removeEventListener('click', clicks)
  })

  it('cleans up its attribute and listeners when stopped', () => {
    expect(document.body.hasAttribute('data-bbg-live2d-drag')).toBe(true)

    stop?.()
    stop = undefined

    expect(document.body.hasAttribute('data-bbg-live2d-drag')).toBe(false)

    drag(100, 600, 300, 400)
    expect(waifu.style.left).toBe('')
    expect(waifu.style.getPropertyValue('--bbg-waifu-bottom')).toBe('')
  })
})
