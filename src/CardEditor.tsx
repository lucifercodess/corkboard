import { useEffect, useState, type Dispatch } from 'react'
import { LABEL_COLORS, type Card } from './model'
import type { Action } from './reducer'

export function CardEditor({ card, dispatch, onClose }: { card: Card; dispatch: Dispatch<Action>; onClose: () => void }) {
  const [title, setTitle] = useState(card.title)
  const [notes, setNotes] = useState(card.notes)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function commit() {
    dispatch({ type: 'editCard', cardId: card.id, patch: { title, notes } })
  }

  return (
    <div className="backdrop" onMouseDown={onClose}>
      <div className="editor" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Edit card">
        <input className="editor-title" value={title} onChange={(e) => setTitle(e.target.value)} onBlur={commit} />
        <label>
          Notes
          <textarea rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={commit} />
        </label>
        <label>
          Due date
          <input
            type="date"
            value={card.due ?? ''}
            onChange={(e) => dispatch({ type: 'editCard', cardId: card.id, patch: { due: e.target.value || null } })}
          />
        </label>
        <div className="label-row">
          {LABEL_COLORS.map((c) => (
            <button
              key={c}
              className={`dot big ${c} ${card.labels.includes(c) ? 'on' : ''}`}
              title={c}
              onClick={() => dispatch({ type: 'toggleLabel', cardId: card.id, label: c })}
            />
          ))}
        </div>
        <div className="editor-actions">
          <button
            className="danger"
            onClick={() => {
              dispatch({ type: 'removeCard', cardId: card.id })
              onClose()
            }}
          >
            Delete card
          </button>
          <button
            onClick={() => {
              commit()
              onClose()
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
