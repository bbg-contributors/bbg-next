import type { Friend } from './parser.ts'

export function span(className: string, text: string): HTMLSpanElement {
  const node = document.createElement('span')
  node.className = className
  node.textContent = text

  return node
}

export function createFriendCard({ name, url, avatar, description }: Friend): HTMLAnchorElement {
  const link = document.createElement('a')
  link.className = 'bbg-friend'
  link.href = url
  link.target = '_blank'
  link.rel = 'noopener'
  if (description !== '') link.title = description

  const initial = span('bbg-friend-avatar', [...name][0] ?? '')

  if (avatar === null) {
    link.append(initial)
  } else {
    const image = document.createElement('img')
    image.className = 'bbg-friend-avatar'
    image.src = avatar
    image.alt = ''
    image.loading = 'lazy'
    image.decoding = 'async'
    image.addEventListener('error', () => void image.replaceWith(initial), { once: true })
    link.append(image)
  }

  link.append(span('bbg-friend-name', name))
  if (description !== '') link.append(span('bbg-friend-description', description))

  return link
}
