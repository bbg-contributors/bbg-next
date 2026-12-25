export interface PageText {
  readonly nodes: readonly Text[]
  /** `nodes` joined, the text that offsets passed to {@link reveal} count in */
  readonly text: string
}

/** Text of the document on screen, omitting typeset formulas and elements drawn from `data-source` */
export function documentText(): PageText {
  const content = document.querySelector(':is(bbg-article-view, bbg-page-view) .bbg-content')
  if (content === null) return { nodes: [], text: '' }

  const walker = document.createTreeWalker(content, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: node =>
      !(node instanceof Element)
        ? NodeFilter.FILTER_ACCEPT
        : node.matches('math, [data-source]')
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_SKIP,
  })
  const nodes: Text[] = []
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) nodes.push(node as Text)

  return { nodes, text: nodes.map(node => node.data).join('') }
}

/** Selects `[from, to)` across `nodes` and scrolls it to the middle of the screen */
export function reveal(nodes: readonly Text[], from: number, to: number): void {
  const range = document.createRange()
  let offset = 0
  for (const node of nodes) {
    const end = offset + node.length
    if (from >= offset && from < end) range.setStart(node, from - offset)
    if (to > offset && to <= end) {
      range.setEnd(node, to - offset)
      break
    }
    offset = end
  }

  const selection = getSelection()
  selection?.removeAllRanges()
  selection?.addRange(range)

  const box = range.getBoundingClientRect()
  scrollBy({ top: box.top + box.height / 2 - innerHeight / 2 })
}
