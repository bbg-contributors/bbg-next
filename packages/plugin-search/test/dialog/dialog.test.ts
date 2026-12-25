// @vitest-environment happy-dom
import type { ArticleEntry } from '@bbg-next/plugin'
import { afterEach, describe, expect, it } from 'vitest'
import { createSearchDialog } from '../../src/dialog/dialog.ts'
import { wordsFor } from '../../src/words.ts'
import { article } from '../article.ts'

const notes = [1, 2, 3].map(n => article(`note-${n}`, `Note ${n}`))

function open(articles: readonly ArticleEntry[]): { dialog: HTMLDialogElement; input: HTMLInputElement } {
  createSearchDialog({
    words: wordsFor('en'),
    articles,
    href: route => (route.type === 'article' ? `#/article/${route.slug}` : '#/'),
  }).open()
  const dialog = document.querySelector<HTMLDialogElement>('dialog.bbg-search')
  const input = dialog?.querySelector<HTMLInputElement>('.bbg-search-input')
  if (!dialog || !input) throw new Error('no search drawn')

  return { dialog, input }
}

function type(input: HTMLInputElement, text: string): void {
  input.value = text
  input.dispatchEvent(new Event('input'))
}

function press(input: HTMLInputElement, key: string, isComposing = false): void {
  input.dispatchEvent(new KeyboardEvent('keydown', { key, isComposing, cancelable: true }))
}

function active(dialog: HTMLDialogElement): string | null | undefined {
  return dialog.querySelector('[data-active] .bbg-search-name')?.textContent
}

function point(dialog: HTMLDialogElement, type: 'pointerdown' | 'pointerup', at: number): void {
  dialog.dispatchEvent(new PointerEvent(type, { clientX: at, clientY: at, bubbles: true }))
}

describe('the search dialog', () => {
  afterEach(() => {
    document.body.replaceChildren()
  })

  it('leaves the results out when nothing is typed and there are no articles', () => {
    const { dialog } = open([])

    expect(dialog.querySelector<HTMLElement>('.bbg-search-results')?.hidden).toBe(true)
    expect(dialog.querySelector('.bbg-search-nothing')?.textContent).toBe('')
  })

  it('says so when nothing is found', () => {
    const { dialog, input } = open(notes)
    type(input, 'nowhere')

    expect(dialog.querySelector<HTMLElement>('.bbg-search-results')?.hidden).toBe(true)
    expect(dialog.querySelector('.bbg-search-nothing')?.textContent).toBe('Could not find a result')
  })

  it('walks the results with the arrow keys, round from either end, and opens the active one on Enter', () => {
    const { dialog, input } = open(notes)
    type(input, 'note')

    expect(active(dialog)).toBe('Note 1')
    press(input, 'ArrowDown')
    expect(active(dialog)).toBe('Note 2')
    press(input, 'ArrowUp')
    press(input, 'ArrowUp')
    expect(active(dialog)).toBe('Note 3')
    expect(input.getAttribute('aria-activedescendant')).toBe(dialog.querySelector('[data-active]')?.id)

    press(input, 'Enter', true)
    expect(dialog.open).toBe(true)

    press(input, 'Enter')
    expect(dialog.open).toBe(false)
  })

  it('clears the query from its own button and keeps the typing in the box', () => {
    const { dialog, input } = open(notes)
    const clear = dialog.querySelector<HTMLButtonElement>('.bbg-search-clear')
    expect(clear?.hidden).toBe(true)

    type(input, 'note 2')
    expect(clear?.hidden).toBe(false)

    clear?.click()
    expect(input.value).toBe('')
    expect(clear?.hidden).toBe(true)
    expect(document.activeElement).toBe(input)
    expect(dialog.querySelector('.bbg-search-heading')?.textContent).toBe('Recent articles')
  })

  it('closes at once from its close button when there is no exit transition to wait for', () => {
    const { dialog } = open(notes)
    dialog.querySelector<HTMLButtonElement>('.bbg-search-close')?.click()

    expect(dialog.open).toBe(false)
  })

  it('caps rendered search matches at fifty articles', () => {
    const many = Array.from({ length: 55 }, (_, index) => article(`item-${index}`, `Item ${index}`))
    const { dialog, input } = open(many)
    type(input, 'item')

    expect(dialog.querySelectorAll('.bbg-search-name')).toHaveLength(50)
  })

  it('closes on a press outside it, but not on a selection dragged out of it', () => {
    const { dialog } = open(notes)

    point(dialog, 'pointerdown', 0)
    point(dialog, 'pointerup', 500)
    expect(dialog.open).toBe(true)

    point(dialog, 'pointerdown', 500)
    point(dialog, 'pointerup', 500)
    expect(dialog.open).toBe(false)
  })
})
