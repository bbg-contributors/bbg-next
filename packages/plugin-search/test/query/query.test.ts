// @vitest-environment happy-dom
import type { Query } from '../../src/query/query.ts'
import { describe, expect, it } from 'vitest'
import { around, holds, mark, parseQuery } from '../../src/query/query.ts'

function query(text: string): Query {
  const parsed = parseQuery(text)
  if (parsed === null) throw new Error(`no query in ${JSON.stringify(text)}`)

  return parsed
}

describe('a query', () => {
  it('is nothing for blank input, and holds only when every word is found literally, whatever the case', () => {
    expect(parseQuery(' \t\n')).toBeNull()
    expect(holds(query('a.b C'), 'xx A.B c')).toBe(true)
    expect(holds(query('a.b'), 'axb')).toBe(false)
    expect(holds(query('a c'), 'a b')).toBe(false)
  })

  it('marks every hit as its own node, the longer of two overlapping words first', () => {
    const nodes = mark('Vue and vuex', query('vue vuex'))

    expect(nodes.map(node => node.textContent).join('')).toBe('Vue and vuex')
    expect(nodes.filter(node => node.nodeName === 'MARK').map(node => node.textContent)).toEqual(['Vue', 'vuex'])
  })

  it('cuts a line round a hit, with an ellipsis where the text goes on', () => {
    const text = `${'a'.repeat(40)} hit ${'b'.repeat(80)}`
    const line = around(text, text.indexOf('hit'))

    expect(line.startsWith('…')).toBe(true)
    expect(line.endsWith('…')).toBe(true)
    expect(line).toContain('hit')
    expect(around('just a hit', 7)).toBe('just a hit')
  })
})
