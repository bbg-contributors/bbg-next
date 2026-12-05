export type ColorScheme = 'light' | 'dark'

/** `auto` follows the operating system */
export type ColorSchemePreference = ColorScheme | 'auto'

/** The runtime owns the scheme, since it tells the plugins too. A theme drives and watches it through this rather than keeping its own */
export interface ColorSchemeControl {
  /** What the page is painted as, with `auto` already resolved */
  readonly current: () => ColorScheme
  readonly preference: () => ColorSchemePreference
  readonly set: (preference: ColorSchemePreference) => void
  /** Called with the scheme now, and again on every change. Returns an unsubscribe */
  readonly subscribe: (handler: (scheme: ColorScheme) => void) => () => void
}
