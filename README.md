# Corkboard

A small kanban board that runs in the browser. Make columns, add cards, drag them around, give them labels, notes and due dates.

## Run it

```
npm install
npm run dev
```

Then open the address Vite prints (usually http://localhost:5173).

```
npm test        # reducer tests
npm run build   # type check and production build
```

## How it works

- `src/model.ts` holds the board shape: columns in order, each with a list of card ids, and a map of cards.
- `src/reducer.ts` is the only place the board changes. Every edit is an action (add card, move card, toggle label and so on).
- `src/storage.ts` saves the board to `localStorage` after every change and loads a sample board the first time.
- `src/App.tsx` is the board view with drag and drop; `src/CardEditor.tsx` is the card dialog.

## Known limits

- One board, one person, one browser. Nothing is shared between tabs or devices; two open tabs overwrite each other's saves.
- No undo.
- Dragging is turned off while a search or label filter is active.
- Drag and drop uses the HTML5 API, so it does not work on touch screens.
