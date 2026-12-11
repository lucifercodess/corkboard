import { describe, expect, it } from 'vitest'
import { emptyBoard, type Board } from './model'
import { reduce, visibleCardIds } from './reducer'
import { sampleBoard } from './storage'

function boardWith(columns: string[], cardsPer = 0): Board {
  let b = emptyBoard('t')
  for (const t of columns) b = reduce(b, { type: 'addColumn', title: t })
  for (const col of b.columnIds) {
    for (let i = 0; i < cardsPer; i++) b = reduce(b, { type: 'addCard', columnId: col, title: `card ${i}` })
  }
  return b
}

function allCardIdsInColumns(b: Board) {
  return b.columnIds.flatMap((id) => b.columns[id].cardIds)
}

describe('reducer', () => {
  it('adds columns and cards, ignoring blank titles', () => {
    let b = boardWith(['A'])
    b = reduce(b, { type: 'addColumn', title: '   ' })
    expect(b.columnIds).toHaveLength(1)
    b = reduce(b, { type: 'addCard', columnId: b.columnIds[0], title: ' x ' })
    b = reduce(b, { type: 'addCard', columnId: b.columnIds[0], title: '' })
    const ids = b.columns[b.columnIds[0]].cardIds
    expect(ids).toHaveLength(1)
    expect(b.cards[ids[0]].title).toBe('x')
  })

  it('moves a card within the same column', () => {
    let b = boardWith(['A'], 3)
    const col = b.columnIds[0]
    const [c0, c1, c2] = b.columns[col].cardIds
    b = reduce(b, { type: 'moveCard', cardId: c0, toColumnId: col, toIndex: 2 })
    expect(b.columns[col].cardIds).toEqual([c1, c2, c0])
  })

  it('moves a card across columns and clamps the index', () => {
    let b = boardWith(['A', 'B'], 2)
    const [a, bb] = b.columnIds
    const moving = b.columns[a].cardIds[0]
    b = reduce(b, { type: 'moveCard', cardId: moving, toColumnId: bb, toIndex: 99 })
    expect(b.columns[a].cardIds).not.toContain(moving)
    expect(b.columns[bb].cardIds.at(-1)).toBe(moving)
  })

  it('removing a column removes its cards', () => {
    let b = boardWith(['A', 'B'], 2)
    const [a] = b.columnIds
    const gone = b.columns[a].cardIds
    b = reduce(b, { type: 'removeColumn', columnId: a })
    for (const id of gone) expect(b.cards[id]).toBeUndefined()
    expect(Object.keys(b.cards)).toHaveLength(2)
  })

  it('toggles labels on and off', () => {
    let b = boardWith(['A'], 1)
    const id = b.columns[b.columnIds[0]].cardIds[0]
    b = reduce(b, { type: 'toggleLabel', cardId: id, label: 'red' })
    expect(b.cards[id].labels).toEqual(['red'])
    b = reduce(b, { type: 'toggleLabel', cardId: id, label: 'red' })
    expect(b.cards[id].labels).toEqual([])
  })

  it('keeps every card in exactly one column through random moves', () => {
    let b = boardWith(['A', 'B', 'C'], 4)
    let seed = 7
    const rand = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return seed % n
    }
    for (let i = 0; i < 500; i++) {
      const ids = Object.keys(b.cards)
      b = reduce(b, {
        type: 'moveCard',
        cardId: ids[rand(ids.length)],
        toColumnId: b.columnIds[rand(b.columnIds.length)],
        toIndex: rand(6),
      })
    }
    const placed = allCardIdsInColumns(b)
    expect(new Set(placed).size).toBe(placed.length)
    expect(placed.sort()).toEqual(Object.keys(b.cards).sort())
  })

  it('filters by text and label', () => {
    const b = sampleBoard()
    const ideas = b.columnIds[0]
    expect(visibleCardIds(b, ideas, 'poster', null)).toHaveLength(1)
    expect(visibleCardIds(b, ideas, '', 'purple')).toHaveLength(1)
    expect(visibleCardIds(b, ideas, '', 'red')).toHaveLength(0)
  })
})
