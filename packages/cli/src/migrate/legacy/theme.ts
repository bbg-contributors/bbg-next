import type { Json } from './json.ts'
import { flag, group, strings, text } from './json.ts'

interface LegacyLive2d {
  readonly widget: string
  readonly tips: string
  readonly models: string
  readonly tools: readonly string[]
}

export interface LegacyTheme {
  /** What a third-party theme brought into the site, `null` while the official one was in use */
  readonly thirdParty: readonly string[] | null
  readonly bar: string
  readonly barText: string
  readonly link: string
  readonly solidBackground: string
  readonly wallpaper: string
  /** `null` while it was off. `widget` and `tips` are `''` for the stock ones, `models` for none set */
  readonly live2d: LegacyLive2d | null
}

const stockWidget = 'https://fastly.jsdelivr.net/gh/stevenjoezhang/live2d-widget@latest/'

function parseLive2d(settings: Json): LegacyLive2d | null {
  if (!flag(settings, '是否启用live2d-widget', false)) return null

  const widgetSettings = group(settings, 'live2d-widget设置')
  const address = text(widgetSettings, 'widget路径').trim()
  const tips = text(widgetSettings, 'tips路径').trim()
  const switches = group(widgetSettings, '功能设置')

  return {
    widget: address === stockWidget ? '' : address,
    tips: tips === `${stockWidget}waifu-tips.json` ? '' : tips,
    models: text(widgetSettings, 'api路径').trim(),
    tools: Object.keys(switches).filter(tool => switches[tool] === true),
  }
}

export function parseLegacyTheme(blog: Json): LegacyTheme {
  const settings = group(blog, '全局主题设置')
  const background = group(settings, '若使用背景图像，设置为')
  const solid = flag(settings, '是否使用纯色背景（优先级高于背景图像）', false)
    ? text(settings, '若使用纯色背景，颜色为').trim()
    : ''
  const image = !flag(settings, '是否使用背景图像', false)
    ? ''
    : flag(background, '将网站根目录下的background.webp作为背景图像', false)
      ? 'background.webp'
      : flag(background, '将某个url作为背景图像', false)
        ? text(background, '若将某个url作为背景图像，这个url是').trim()
        : ''

  return {
    thirdParty: flag(settings, '是否使用第三方主题', false) ? strings(settings, '第三方主题文件内容') : null,
    bar: text(settings, '标题栏背景颜色', '#0d6efd').trim(),
    barText: text(settings, '标题栏文字颜色', 'white').trim(),
    link: text(settings, '链接颜色', '#0d6efd').trim(),
    solidBackground: solid,
    // The solid colour goes over any image
    wallpaper: solid === '' ? image : '',
    live2d: parseLive2d(settings),
  }
}
