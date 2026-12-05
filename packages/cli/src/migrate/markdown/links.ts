import { mapProse } from './prose.ts'

// `[text](target` and `![alt](target`, the text holding brackets one deep as a linked image's does
const inlineLink = /(!?)(\[(?:\\.|[^\\[\]]|\[(?:\\.|[^\\[\]])*\])*\]\(\s*)(<[^>\n]*>|[^\s)]+)/g
const absolute = /^(?:[a-z][a-z\d+.-]*:|[/#?])/i

/** The old theme resolved relative links from the site root, and images too unless `images` sat beside the document, where bbg-next resolves both from */
export function rebaseLinks(body: string, images: boolean): string {
  return mapProse(body, prose =>
    prose.replace(inlineLink, (link: string, bang: string, head: string, target: string) => {
      if (bang === '!' && images) return link

      const angled = target.startsWith('<')
      const bare = angled ? target.slice(1, -1) : target
      if (bare === '' || absolute.test(bare)) return link

      return `${bang}${head}${angled ? `<../../${bare}>` : `../../${bare}`}`
    }),
  )
}
