import type { LegacyTheme } from '../legacy/theme.ts'
import type { MigrationState } from './comments.ts'
import { themeConfigPath } from '@bbg-next/core'
import { defaultTheme } from '../../assets/catalog.ts'
import { json } from '../legacy/json.ts'

const officialBlue = '#0d6efd'
const hexColour = /^#[\da-f]{6}$/i
const whites = new Set(['white', '#fff', '#ffffff'])

export function migrateTheme(state: MigrationState, theme: LegacyTheme): string | undefined {
  if (theme.wallpaper !== '') state.writes.set(themeConfigPath(defaultTheme), json({ wallpaper: theme.wallpaper }))
  if (theme.solidBackground !== '') {
    state.warn(`The solid background colour ${theme.solidBackground} is not carried over: ${defaultTheme} has none`)
  }

  const validBar = hexColour.test(theme.bar)
  if (!validBar) state.warn(`The bar colour ${theme.bar} is not a #rrggbb colour, so ${defaultTheme} uses its own`)
  if (!whites.has(theme.barText.toLowerCase()) || theme.link.toLowerCase() !== officialBlue) {
    state.warn(
      `The bar's text colour and the link colour are not carried over: ${defaultTheme} works both out from the seed`,
    )
  }
  if (theme.thirdParty !== null) {
    state.warn(
      `The site used a third-party theme and now uses ${defaultTheme}. What that theme brought is left here to delete: ${theme.thirdParty.join(', ')}`,
    )
  }
  // Its config and tips come from migrateLive2d
  if (theme.live2d !== null) state.plugins.push('live2d')

  return validBar && theme.bar.toLowerCase() !== officialBlue ? theme.bar : undefined
}
