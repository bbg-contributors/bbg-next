// Where a render leaves the reader. Back and forward render after the browser would have restored the position, so the runtime keeps each history entry's position itself, under a key in the entry's state

/** Once every picture in `element` has loaded or failed, or a second has gone by */
async function pictures(element: HTMLElement): Promise<void> {
  const loading = [...element.querySelectorAll('img')]
    .filter(image => !image.complete)
    .map(async image => image.decode().catch(() => {}))

  await Promise.race([Promise.all(loading), new Promise(resolve => void setTimeout(resolve, 1000))])
}

/** No fragment, or one naming nothing, means the top */
export function reveal(fragment: string, behavior: ScrollBehavior): void {
  const target = fragment === '' ? null : document.getElementById(fragment)
  if (target === null) scrollTo({ top: 0, behavior })
  else target.scrollIntoView({ behavior })
}

/** Pictures still loading can leave the page too short to get there, so once they are in it tries again, unless the reader has moved on */
export function scrollBack(top: number, element: HTMLElement): void {
  scrollTo({ top, behavior: 'instant' })
  const reached = scrollY

  void pictures(element).then(() => {
    if (element.isConnected && scrollY === reached) scrollTo({ top, behavior: 'instant' })
  })
}
