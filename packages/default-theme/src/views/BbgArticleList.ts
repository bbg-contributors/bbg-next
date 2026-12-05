import type { ArticleListModel } from '@bbg-next/view'
import { enter, labels } from '@bbg-next/default-theme-shared'
import { articleCard, pageLink } from '../article/card.ts'
import { el, markCurrent } from '../primitives/dom.ts'
import { main } from '../primitives/layout.ts'
import { ModelElement } from '../primitives/modelElement.ts'

export class BbgArticleList extends ModelElement<ArticleListModel> {
  readonly #cards = el('div')
  readonly #pages = el('nav', 'bbg-pagination flex flex-wrap gap-1')
  readonly #count = el('p', 'mt-6 mb-4 text-muted')
  readonly #main = main(this.#cards, this.#pages, this.#count)

  protected override build(): void {
    this.append(this.#main)
  }

  protected override update(model: ArticleListModel): void {
    const t = labels()

    if (this.changed('cards', model.articles)) {
      this.#cards.replaceChildren(
        ...(model.articles.length === 0
          ? [el('p', 'py-12 text-muted', t.empty)]
          : model.articles.map(entry => articleCard(entry, t))),
      )
      enter(this.#main)
    }

    // From one page of the list to the next, only the mark moves.
    const hrefs = model.pageLinks.map(page => page.href)
    if (this.changed('pages', hrefs)) this.#pages.replaceChildren(...model.pageLinks.map(pageLink))
    markCurrent(this.#pages.children, model.pageLinks)

    const count = t.pageOf(model.page, model.totalPages)
    if (this.#count.textContent !== count) this.#count.textContent = count
    this.#pages.hidden = model.totalPages <= 1
    this.#count.hidden = model.totalPages <= 1
  }
}
