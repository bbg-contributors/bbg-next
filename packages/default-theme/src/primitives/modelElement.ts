/** Light DOM on purpose: one stylesheet then covers the page and the rendered markdown alike */
export abstract class ModelElement<Model> extends HTMLElement {
  #model: Model | undefined
  #built = false
  readonly #drawn = new Map<string, string>()

  set model(value: Model) {
    this.#model = value
    if (this.isConnected) this.#draw(value)
  }

  get model(): Model | undefined {
    return this.#model
  }

  connectedCallback(): void {
    if (this.#model !== undefined) this.#draw(this.#model)
  }

  #draw(model: Model): void {
    if (!this.#built) {
      this.#built = true
      this.build()
    }
    this.update(model)
  }

  /** The markup that stays, put up once before the first model is drawn. */
  protected build(): void {}

  protected abstract update(model: Model): void

  /** Whether `part` differs from what it was last drawn from, so an element redraws only what changed. */
  protected changed(part: string, value: unknown): boolean {
    // Wrapped, or a part whose value is `undefined` would not encode.
    const now = JSON.stringify([value])
    if (this.#drawn.get(part) === now) return false

    this.#drawn.set(part, now)

    return true
  }
}
