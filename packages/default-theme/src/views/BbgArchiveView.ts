import type { Labels } from '@bbg-next/default-theme-shared'
import type { ArchiveModel } from '@bbg-next/view'
import { enter, labels } from '@bbg-next/default-theme-shared'
import { Tags } from 'lucide'
import { archiveEntry, colouredTag } from '../archive/entry.ts'
import { archiveTabs, byTag, byYear } from '../archive/tabs.ts'
import { el, icon } from '../primitives/dom.ts'
import { banner, main, panel, retitle } from '../primitives/layout.ts'
import { ModelElement } from '../primitives/modelElement.ts'

function taggedTitle(tag: string, t: Labels): HTMLElement {
  const [before, after] = t.tagged
  const title = el('span')
  title.append(icon(Tags), ` ${before}`, colouredTag(tag), after)

  return title
}

export class BbgArchiveView extends ModelElement<ArchiveModel> {
  readonly #banner = banner()
  readonly #main = main()

  protected override build(): void {
    this.append(this.#banner, this.#main)
  }

  protected override update(model: ArchiveModel): void {
    const t = labels()
    if (this.changed('title', model.tag)) {
      retitle(this.#banner, model.tag === null ? t.archive : taggedTitle(model.tag, t))
    }

    if (this.changed('articles', model)) {
      this.#main.replaceChildren(
        ...(model.tag === null
          ? archiveTabs([
              [t.byTag, byTag(model.articles, t)],
              [t.byYear, byYear(model.articles, t)],
            ])
          : [panel(...model.articles.map(card => archiveEntry(card, t)))]),
      )
      enter(this.#main)
    }
  }
}
