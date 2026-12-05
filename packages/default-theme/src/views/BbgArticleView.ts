import type { Labels } from '@bbg-next/default-theme-shared'
import type { ArticleModel } from '@bbg-next/view'
import { enter, labels } from '@bbg-next/default-theme-shared'
import { ArrowLeft, ArrowRight } from 'lucide'
import { neighbourCard } from '../article/neighbour.ts'
import { metaRow } from '../meta/meta.ts'
import { el, icon } from '../primitives/dom.ts'
import { banner, main, retitle } from '../primitives/layout.ts'
import { ModelElement } from '../primitives/modelElement.ts'

function below(model: ArticleModel, t: Labels): Node[] {
  const nodes: Node[] = []
  if (model.unlisted) {
    nodes.push(
      el(
        'span',
        'bbg-unlisted mb-2 inline-block rounded border border-dashed border-current px-2 text-xs text-muted',
        t.unlisted,
      ),
    )
  }
  nodes.push(metaRow(model, t))

  return nodes
}

export class BbgArticleView extends ModelElement<ArticleModel> {
  readonly #banner = banner()
  readonly #content = el('div', 'bbg-content my-7.5 rounded-md bg-surface px-[4%] py-7.5 shadow-card')
  readonly #neighbours = el('nav', 'bbg-neighbours my-7.5 grid grid-cols-2 gap-6')
  readonly #main = main(this.#content, this.#neighbours)

  protected override build(): void {
    this.append(this.#banner, this.#main)
  }

  protected override update(model: ArticleModel): void {
    // All the banner shows, so it is filled again only when one of them differs.
    const heading = [model.title, model.created, model.updated, model.tags, model.unlisted]
    if (this.changed('banner', heading)) retitle(this.#banner, model.title, ...below(model, labels()))

    if (this.changed('html', model.html)) {
      this.#content.innerHTML = model.html
      enter(this.#main)
    }

    if (this.changed('neighbours', [model.previous, model.next, model.unlisted])) {
      const t = labels()
      // An unlisted article sits in no order, so it has no way on.
      this.#neighbours.hidden = model.unlisted
      this.#neighbours.replaceChildren(
        ...(model.unlisted
          ? []
          : [
              neighbourCard(model.previous, 'prev', [icon(ArrowLeft), ` ${t.previous}`], t),
              neighbourCard(model.next, 'next', [`${t.next} `, icon(ArrowRight)], t),
            ]),
      )
    }
  }
}
