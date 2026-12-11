export type LabelColor = 'red' | 'amber' | 'green' | 'blue' | 'purple'

export const LABEL_COLORS: LabelColor[] = ['red', 'amber', 'green', 'blue', 'purple']

export interface Card {
  id: string
  title: string
  notes: string
  labels: LabelColor[]
  due: string | null // yyyy-mm-dd
  createdAt: number
}

export interface Column {
  id: string
  title: string
  cardIds: string[]
}

export interface Board {
  id: string
  title: string
  columnIds: string[]
  columns: Record<string, Column>
  cards: Record<string, Card>
}

let counter = 0
export function newId(prefix: string): string {
  counter += 1
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

export function newCard(title: string): Card {
  return { id: newId('c'), title, notes: '', labels: [], due: null, createdAt: Date.now() }
}

export function newColumn(title: string): Column {
  return { id: newId('col'), title, cardIds: [] }
}

export function emptyBoard(title: string): Board {
  return { id: newId('b'), title, columnIds: [], columns: {}, cards: {} }
}

/** Which column holds a card, or null. */
export function columnOf(board: Board, cardId: string): Column | null {
  for (const id of board.columnIds) {
    const col = board.columns[id]
    if (col.cardIds.includes(cardId)) return col
  }
  return null
}
