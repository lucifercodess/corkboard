import { columnOf, newCard, newColumn, type Board, type Card, type LabelColor } from './model'

export type Action =
  | { type: 'renameBoard'; title: string }
  | { type: 'addColumn'; title: string }
  | { type: 'renameColumn'; columnId: string; title: string }
  | { type: 'removeColumn'; columnId: string }
  | { type: 'moveColumn'; columnId: string; toIndex: number }
  | { type: 'addCard'; columnId: string; title: string }
  | { type: 'editCard'; cardId: string; patch: Partial<Pick<Card, 'title' | 'notes' | 'due'>> }
  | { type: 'toggleLabel'; cardId: string; label: LabelColor }
  | { type: 'moveCard'; cardId: string; toColumnId: string; toIndex: number }
  | { type: 'removeCard'; cardId: string }

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n))
}

export function reduce(board: Board, action: Action): Board {
  switch (action.type) {
    case 'renameBoard': {
      const title = action.title.trim()
      return title ? { ...board, title } : board
    }
    case 'addColumn': {
      const title = action.title.trim()
      if (!title) return board
      const col = newColumn(title)
      return { ...board, columnIds: [...board.columnIds, col.id], columns: { ...board.columns, [col.id]: col } }
    }
    case 'renameColumn': {
      const col = board.columns[action.columnId]
      const title = action.title.trim()
      if (!col || !title) return board
      return { ...board, columns: { ...board.columns, [col.id]: { ...col, title } } }
    }
    case 'removeColumn': {
      const col = board.columns[action.columnId]
      if (!col) return board
      const columns = { ...board.columns }
      delete columns[col.id]
      const cards = { ...board.cards }
      for (const id of col.cardIds) delete cards[id]
      return { ...board, columnIds: board.columnIds.filter((id) => id !== col.id), columns, cards }
    }
    case 'moveColumn': {
      const from = board.columnIds.indexOf(action.columnId)
      if (from < 0) return board
      const ids = board.columnIds.filter((id) => id !== action.columnId)
      ids.splice(clamp(action.toIndex, 0, ids.length), 0, action.columnId)
      return { ...board, columnIds: ids }
    }
    case 'addCard': {
      const col = board.columns[action.columnId]
      const title = action.title.trim()
      if (!col || !title) return board
      const card = newCard(title)
      return {
        ...board,
        cards: { ...board.cards, [card.id]: card },
        columns: { ...board.columns, [col.id]: { ...col, cardIds: [...col.cardIds, card.id] } },
      }
    }
    case 'editCard': {
      const card = board.cards[action.cardId]
      if (!card) return board
      const patch = { ...action.patch }
      if (patch.title !== undefined) {
        patch.title = patch.title.trim()
        if (!patch.title) delete patch.title
      }
      return { ...board, cards: { ...board.cards, [card.id]: { ...card, ...patch } } }
    }
    case 'toggleLabel': {
      const card = board.cards[action.cardId]
      if (!card) return board
      const labels = card.labels.includes(action.label)
        ? card.labels.filter((l) => l !== action.label)
        : [...card.labels, action.label]
      return { ...board, cards: { ...board.cards, [card.id]: { ...card, labels } } }
    }
    case 'moveCard': {
      const from = columnOf(board, action.cardId)
      const to = board.columns[action.toColumnId]
      if (!from || !to) return board
      const columns = { ...board.columns }
      const fromIds = from.cardIds.filter((id) => id !== action.cardId)
      columns[from.id] = { ...from, cardIds: fromIds }
      const targetIds = from.id === to.id ? fromIds.slice() : to.cardIds.slice()
      targetIds.splice(clamp(action.toIndex, 0, targetIds.length), 0, action.cardId)
      columns[to.id] = { ...columns[to.id], cardIds: targetIds }
      return { ...board, columns }
    }
    case 'removeCard': {
      const col = columnOf(board, action.cardId)
      if (!col) return board
      const cards = { ...board.cards }
      delete cards[action.cardId]
      return {
        ...board,
        cards,
        columns: { ...board.columns, [col.id]: { ...col, cardIds: col.cardIds.filter((id) => id !== action.cardId) } },
      }
    }
  }
}

/** Cards matching a search string and/or label filter, in board order. */
export function visibleCardIds(board: Board, columnId: string, query: string, label: LabelColor | null): string[] {
  const col = board.columns[columnId]
  if (!col) return []
  const q = query.trim().toLowerCase()
  return col.cardIds.filter((id) => {
    const card = board.cards[id]
    if (!card) return false
    if (label && !card.labels.includes(label)) return false
    if (!q) return true
    return card.title.toLowerCase().includes(q) || card.notes.toLowerCase().includes(q)
  })
}
