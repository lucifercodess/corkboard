import { emptyBoard, type Board } from './model'
import { reduce } from './reducer'

const KEY = 'corkboard:board:v1'

function isBoard(x: unknown): x is Board {
  const b = x as Board
  return (
    !!b &&
    typeof b.id === 'string' &&
    typeof b.title === 'string' &&
    Array.isArray(b.columnIds) &&
    typeof b.columns === 'object' &&
    typeof b.cards === 'object' &&
    b.columnIds.every((id) => b.columns[id] && Array.isArray(b.columns[id].cardIds))
  )
}

export function loadBoard(): Board {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (isBoard(parsed)) return parsed
    }
  } catch {
    // Fall through to the sample board.
  }
  return sampleBoard()
}

export function saveBoard(board: Board) {
  try {
    localStorage.setItem(KEY, JSON.stringify(board))
  } catch {
    // Ignore quota or privacy-mode errors; edits stay in memory.
  }
}

export function sampleBoard(): Board {
  let b = emptyBoard('Garden club spring plan')
  for (const t of ['Ideas', 'This week', 'Doing', 'Done']) b = reduce(b, { type: 'addColumn', title: t })
  const [ideas, week, doing, done] = b.columnIds
  const add = (col: string, title: string) => {
    b = reduce(b, { type: 'addCard', columnId: col, title })
    const col_ = b.columns[col]
    return col_.cardIds[col_.cardIds.length - 1]
  }
  add(ideas, 'Seed swap table at the market')
  const poster = add(ideas, 'Poster for the open day')
  b = reduce(b, { type: 'toggleLabel', cardId: poster, label: 'purple' })
  const beds = add(week, 'Order soil for the raised beds')
  b = reduce(b, { type: 'toggleLabel', cardId: beds, label: 'amber' })
  b = reduce(b, { type: 'editCard', cardId: beds, patch: { notes: 'Ask about bulk delivery.', due: '2026-03-14' } })
  add(week, 'Fix the shed door hinge')
  const rota = add(doing, 'Watering rota for April')
  b = reduce(b, { type: 'toggleLabel', cardId: rota, label: 'blue' })
  add(done, 'Book the community hall')
  return b
}
