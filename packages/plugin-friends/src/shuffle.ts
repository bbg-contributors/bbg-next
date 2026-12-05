// Only turning it off is remembered, since on is where every visitor starts
const shuffleKey = 'bbg-friends-shuffle'

export function isShuffleEnabled(): boolean {
  try {
    return localStorage.getItem(shuffleKey) !== 'off'
  } catch {
    return true
  }
}

export function saveShufflePreference(enabled: boolean): void {
  try {
    if (enabled) localStorage.removeItem(shuffleKey)
    else localStorage.setItem(shuffleKey, 'off')
  } catch {
    // Storage refused: choice holds for this page only
  }
}
