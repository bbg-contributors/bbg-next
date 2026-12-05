import type { ThemeContext } from '@bbg-next/view'
import { ripples } from '../interaction/ripple.ts'
import { paint } from './palette.ts'
import { layWallpaper } from './wallpaper.ts'

export function decorate(context: ThemeContext): void {
  paint(context.colorScheme, context.seed)
  ripples()
  const { wallpaper } = context.options
  if (typeof wallpaper === 'string') layWallpaper(wallpaper)
}
