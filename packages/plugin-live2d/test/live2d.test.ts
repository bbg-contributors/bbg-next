// @vitest-environment happy-dom
import { createPluginContext } from '@bbg-next/plugin/testing'
import cubism2Path from 'live2d-widgets/dist/live2d.min.js?url&no-inline'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setup } from '../src/index.ts'
import ja from '../src/tips/ja.json?url&no-inline'

const initWidget = vi.hoisted(() => vi.fn<(config: Readonly<Record<string, unknown>>) => void>())
// happy-dom draws no WebGL, so this stands in for what the widget's browser build defines.
vi.mock('live2d-widgets/dist/waifu-tips.js', () => {
  window.initWidget = initWidget

  return {}
})

async function start(width: number, options: Readonly<Record<string, unknown>> = {}): Promise<void> {
  vi.stubGlobal('screen', { width })
  setup(createPluginContext({ options, site: { lang: 'ja' } }))
  // The widget arrives a few promises later.
  await import('../src/widget.ts')
  await new Promise(resolve => setTimeout(resolve))
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
  initWidget.mockClear()
  document.head.replaceChildren()
  document.body.replaceChildren()
  document.body.removeAttribute('data-bbg-live2d-drag')
})

describe('live2d', () => {
  it('stays off a phone, as the old bbg did', async () => {
    await start(390)

    expect(initWidget).not.toHaveBeenCalled()
  })

  it('starts the widget with the cores it brings and tips in the site’s language, enables dragging by default, strips drag before initWidget, and drops the bottom spacer', async () => {
    await start(1280, { cdnPath: 'https://models.test/', tools: ['quit'], drag: true })

    expect(initWidget).toHaveBeenCalledExactlyOnceWith({
      waifuPath: ja,
      cubism2Path,
      cubism5Path: 'https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js',
      tools: ['quit'],
      logLevel: 'warn',
      cdnPath: 'https://models.test/',
    })
    expect(document.body.hasAttribute('data-bbg-live2d-drag')).toBe(true)

    const pluginStyle = document.getElementById('bbg-plugin-live2d')?.textContent ?? ''
    expect(pluginStyle).not.toContain('body:has(> #waifu.waifu-active)::after')
  })

  it('disables dragging, omits the drag attribute, and ignores a saved position when drag is false', async () => {
    const saved = JSON.stringify({ left: 120, bottom: 80 })
    localStorage.setItem('bbg-live2d-position', saved)
    document.body.innerHTML =
      '<div id="waifu" class="waifu-active"><div id="waifu-canvas"><canvas id="live2d"></canvas></div></div>'
    const waifu = document.getElementById('waifu') as HTMLElement
    const canvas = document.getElementById('live2d') as HTMLElement

    await start(1280, { drag: false })

    expect(document.body.hasAttribute('data-bbg-live2d-drag')).toBe(false)
    expect(initWidget).toHaveBeenCalledTimes(1)
    expect(initWidget.mock.calls[0]?.[0]).not.toHaveProperty('drag')
    expect(waifu.style.left).toBe('')
    expect(waifu.style.getPropertyValue('--bbg-waifu-bottom')).toBe('')
    expect(localStorage.getItem('bbg-live2d-position')).toBe(saved)

    canvas.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1, clientX: 50, clientY: 700 }),
    )
    window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientX: 250, clientY: 500 }))
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, clientX: 250, clientY: 500 }))

    expect(waifu.style.left).toBe('')
    expect(waifu.style.getPropertyValue('--bbg-waifu-bottom')).toBe('')
  })
})
