import type { Friend } from './parser.ts'
import { readString, wordFor } from '@bbg-next/plugin'
import { createFriendCard, span } from './card.ts'
import { blocks, fetchFriends, parseFriend, webAddress } from './parser.ts'
import { isShuffleEnabled, saveShufflePreference } from './shuffle.ts'

export class BbgFriends extends HTMLElement {
  #drawn = false

  connectedCallback(): void {
    if (this.#drawn) return
    this.#drawn = true

    const base = new URL(this.getAttribute('data-base') ?? '', document.baseURI)
    let shuffled = isShuffleEnabled()

    // Written blocks' cards in source order; fetched sources fill their slot on arrival
    const slots: HTMLAnchorElement[][] = []
    // Drawn once per card so later arrivals slot into the shuffle without moving the rest
    const lots = new WeakMap<HTMLElement, number>()

    const list = document.createElement('div')
    list.className = 'bbg-friends-list'

    const toggle = document.createElement('button')
    toggle.type = 'button'
    toggle.className = 'bbg-friends-shuffle'
    toggle.setAttribute('role', 'switch')
    toggle.append(
      wordFor(document.documentElement.lang, { zh: '随机排列', ja: 'ランダムに並べる' }, 'Shuffle'),
      span('bbg-friends-track', ''),
    )

    const draw = (): void => {
      const cards = slots.flat()
      if (shuffled) cards.sort((a, b) => (lots.get(a) ?? 0) - (lots.get(b) ?? 0))

      toggle.setAttribute('aria-checked', String(shuffled))
      toggle.hidden = cards.length < 2
      list.replaceChildren(...cards)
    }

    const makeCard = (friend: Friend): HTMLAnchorElement => {
      const card = createFriendCard(friend)
      lots.set(card, Math.random())

      return card
    }

    toggle.addEventListener('click', () => {
      shuffled = !shuffled
      saveShufflePreference(shuffled)
      draw()
    })

    for (const fields of blocks(this.getAttribute('data-source') ?? '')) {
      const slot: HTMLAnchorElement[] = []
      slots.push(slot)

      const source = webAddress(readString(fields, 'source', ''), base)
      if (source === null) {
        const found = parseFriend(fields, base)
        if (found !== null) slot.push(makeCard(found))
        continue
      }

      fetchFriends(source).then(
        friends => {
          slot.push(...friends.map(makeCard))
          draw()
        },
        (cause: unknown) => void console.error(`bbg-next: cannot load friends from ${source}`, cause),
      )
    }

    this.replaceChildren(toggle, list)
    draw()
  }
}
