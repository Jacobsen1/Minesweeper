# Minesweeper

Minesweeper built with React 19, Redux Toolkit and MUI, bundled with Vite.
Highscores are stored in MySQL through a small Express API.

## Requirements

- Node.js 26 LTS (see `.nvmrc`; Node >= 22.12 also works)
- MySQL (only needed for highscores)

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` / `npm start` | Start the Vite dev server on http://localhost:3000 |
| `npm run build` | Type-check and build the production bundle into `build/` |
| `npm run preview` | Serve the production build on http://localhost:3000 |
| `npm run typecheck` | Run the TypeScript compiler without emitting |
| `npm run lint` | Lint with oxlint |
| `npm run server` | Start the highscore API on http://localhost:3001 |
| `npm test` | Run the Playwright UI tests (builds and serves the app automatically) |

## Highscore API

The API reads its database settings from environment variables:

| Variable | Default |
| --- | --- |
| `DB_HOST` | `localhost` |
| `DB_USER` | `root` |
| `DB_PASSWORD` | `1234` |
| `DB_NAME` | `minesweeper` |
| `PORT` | `3001` |

The frontend talks to `http://localhost:3001` by default; override it with `VITE_API_URL`.

Expected table:

```sql
CREATE TABLE highscore (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(16) NOT NULL,
  score VARCHAR(8) NOT NULL,
  gametype INT NOT NULL
);
```

## Game hub (Module Federation)

Minesweeper is also a Module Federation remote for the game hub. `npm run build`
emits `build/remoteEntry.js`, exposing `./mount` (a `mount(el, ctx)` function that
returns an unmount function). `npm run preview` serves it with CORS on port 5002.
Set `VITE_BASE` to publish under a sub-path.

Highscores are stored through a `HighscoreStore` (`src/hub/contract.ts`): in the
hub the hub's store is used, standalone they go to `localStorage`
(`game-hub:highscore:minesweeper`). The Express/MySQL server in `src/server` is
kept for later but is no longer used by the app.

### Daily challenge

When the hub starts the game from "Dagens utfordring" it passes `ctx.daily`
(`{ date, seed }`, hub SDK 0.3.0; read in `src/daily.ts` since the game pins
SDK 0.1.0). The mines then come from `mulberry32(seed + board size)` instead
of Math.random, so everyone gets the same boards that day; RESTART replays the
daily. A "Daily <date>" badge shows, and scores are saved and listed with the
variant `daily-<date>:<board size>`. Tests inject a daily as
`window.__gameHubDaily`.
