import { useEffect, useReducer, useState } from 'react'
import { LABEL_COLORS, type LabelColor } from './model'
import { reduce, visibleCardIds } from './reducer'
import { loadBoard, sampleBoard, saveBoard } from './storage'
import { CardEditor } from './CardEditor'

type Drag = { cardId: string } | null

export default function App() {
  const [board, dispatch] = useReducer(reduce, undefined, loadBoard)
  const [query, setQuery] = useState('')
  const [labelFilter, setLabelFilter] = useState<LabelColor | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [drag, setDrag] = useState<Drag>(null)
  const [dropTarget, setDropTarget] = useState<{ columnId: string; index: number } | null>(null)
  const [newColumn, setNewColumn] = useState('')

  useEffect(() => saveBoard(board), [board])

  const filtering = query.trim() !== '' || labelFilter !== null

  function drop(columnId: string, index: number) {
    if (drag) dispatch({ type: 'moveCard', cardId: drag.cardId, toColumnId: columnId, toIndex: index })
    setDrag(null)
    setDropTarget(null)
  }

  return (
    <div className="app">
      <header className="topbar">
        <input
          className="board-title"
          value={board.title}
          onChange={(e) => dispatch({ type: 'renameBoard', title: e.target.value })}
          aria-label="Board title"
        />
        <input
          className="search"
          placeholder="Search cards"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="label-filter" role="group" aria-label="Filter by label">
          {LABEL_COLORS.map((c) => (
            <button
              key={c}
              className={`dot ${c} ${labelFilter === c ? 'on' : ''}`}
              title={`Only ${c}`}
              onClick={() => setLabelFilter(labelFilter === c ? null : c)}
            />
          ))}
        </div>
        <button
          className="ghost"
          onClick={() => {
            if (confirm('Replace this board with the sample board?')) {
              const s = sampleBoard()
              saveBoard(s)
              location.reload()
            }
          }}
        >
          Reset
        </button>
      </header>

      {filtering && <p className="hint">Dragging is turned off while a search or label filter is on.</p>}

      <main className="columns">
        {board.columnIds.map((colId, colIndex) => {
          const col = board.columns[colId]
          const ids = visibleCardIds(board, colId, query, labelFilter)
          return (
            <section
              key={colId}
              className="column"
              onDragOver={(e) => {
                if (!drag || filtering) return
                e.preventDefault()
                if (ids.length === 0) setDropTarget({ columnId: colId, index: 0 })
              }}
              onDrop={(e) => {
                e.preventDefault()
                if (dropTarget?.columnId === colId) drop(colId, dropTarget.index)
                else drop(colId, col.cardIds.length)
              }}
            >
              <div className="column-head">
                <input
                  value={col.title}
                  onChange={(e) => dispatch({ type: 'renameColumn', columnId: colId, title: e.target.value })}
                  aria-label="Column title"
                />
                <span className="count">{col.cardIds.length}</span>
                <button
                  className="icon"
                  title="Move left"
                  disabled={colIndex === 0}
                  onClick={() => dispatch({ type: 'moveColumn', columnId: colId, toIndex: colIndex - 1 })}
                >
                  ‹
                </button>
                <button
                  className="icon"
                  title="Move right"
                  disabled={colIndex === board.columnIds.length - 1}
                  onClick={() => dispatch({ type: 'moveColumn', columnId: colId, toIndex: colIndex + 1 })}
                >
                  ›
                </button>
                <button
                  className="icon"
                  title="Delete column"
                  onClick={() => {
                    if (col.cardIds.length === 0 || confirm(`Delete "${col.title}" and its ${col.cardIds.length} cards?`))
                      dispatch({ type: 'removeColumn', columnId: colId })
                  }}
                >
                  ×
                </button>
              </div>

              <ul className="cards">
                {ids.map((cardId) => {
                  const card = board.cards[cardId]
                  const index = col.cardIds.indexOf(cardId)
                  const showLine = dropTarget?.columnId === colId && dropTarget.index === index
                  return (
                    <li
                      key={cardId}
                      className={`card ${drag?.cardId === cardId ? 'dragging' : ''} ${showLine ? 'drop-before' : ''}`}
                      draggable={!filtering}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'move'
                        e.dataTransfer.setData('text/plain', cardId)
                        setDrag({ cardId })
                      }}
                      onDragEnd={() => {
                        setDrag(null)
                        setDropTarget(null)
                      }}
                      onDragOver={(e) => {
                        if (!drag || filtering) return
                        e.preventDefault()
                        e.stopPropagation()
                        const r = e.currentTarget.getBoundingClientRect()
                        const after = e.clientY > r.top + r.height / 2
                        setDropTarget({ columnId: colId, index: after ? index + 1 : index })
                      }}
                      onClick={() => setEditing(cardId)}
                    >
                      {card.labels.length > 0 && (
                        <div className="labels">
                          {card.labels.map((l) => (
                            <span key={l} className={`pill ${l}`} />
                          ))}
                        </div>
                      )}
                      <div className="card-title">{card.title}</div>
                      {(card.due || card.notes) && (
                        <div className="meta">
                          {card.due && <span>Due {card.due}</span>}
                          {card.notes && <span title="Has notes">≡</span>}
                        </div>
                      )}
                    </li>
                  )
                })}
                {dropTarget?.columnId === colId && dropTarget.index >= col.cardIds.length && drag && (
                  <li className="drop-end" />
                )}
              </ul>

              <AddCard onAdd={(title) => dispatch({ type: 'addCard', columnId: colId, title })} />
            </section>
          )
        })}

        <form
          className="column add-column"
          onSubmit={(e) => {
            e.preventDefault()
            dispatch({ type: 'addColumn', title: newColumn })
            setNewColumn('')
          }}
        >
          <input placeholder="+ Add a column" value={newColumn} onChange={(e) => setNewColumn(e.target.value)} />
        </form>
      </main>

      {editing && board.cards[editing] && (
        <CardEditor
          card={board.cards[editing]}
          dispatch={dispatch}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

function AddCard({ onAdd }: { onAdd: (title: string) => void }) {
  const [text, setText] = useState('')
  return (
    <form
      className="add-card"
      onSubmit={(e) => {
        e.preventDefault()
        onAdd(text)
        setText('')
      }}
    >
      <input placeholder="+ Add a card" value={text} onChange={(e) => setText(e.target.value)} />
    </form>
  )
}
