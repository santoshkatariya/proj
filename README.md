# Problem Marketplace Backend

A simple Express backend for the Problem Marketplace UI in `t.html`.

## Features

- Serves `t.html` as the front page
- Stores problems and solutions in `data/db.json`
- API endpoints:
  - `GET /api/problems`
  - `GET /api/problems/:id`
  - `POST /api/problems`
  - `GET /api/problems/:id/solutions`
  - `POST /api/problems/:id/solutions`
  - `GET /api/leaderboard`
  - `GET /api/stats`

## Run

1. Open a terminal in the project folder.
2. Install dependencies:

```bash
npm install
```

3. Start the server:

```bash
npm start
```

4. Open `http://localhost:4000` in your browser.
