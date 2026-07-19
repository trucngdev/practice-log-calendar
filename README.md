# Practice Log — Backend

Express API backed by PostgreSQL, for the Practice Log calendar app.

## Setup

1. **Create the database** (Postgres must already be installed and running):
   ```bash
   createdb practice_log
   ```

2. **Configure environment**:
   ```bash
   cp .env.example .env
   # edit .env if your Postgres user/password/host differ from the defaults
   ```

3. **Load the schema**:
   ```bash
   psql "$DATABASE_URL" -f schema.sql
   # or, without exporting DATABASE_URL first:
   psql -U postgres -d practice_log -f schema.sql
   ```

4. **Install dependencies and start the server**:
   ```bash
   npm install
   npm start
   ```
   The API listens on `http://localhost:3001` by default (override with `PORT` in `.env`).

5. **Point the frontend at it**: open `practice-calendar.html` and confirm the
   `API_BASE` constant near the top of the `<script>` matches your server's URL
   (`http://localhost:3001/api` by default). Then just open the HTML file in a
   browser — no build step needed.

## API

| Method | Path                                | Body                | Description                          |
|--------|-------------------------------------|----------------------|--------------------------------------|
| GET    | /api/subjects                       | —                    | List all subjects                    |
| POST   | /api/subjects                       | `{ name }`           | Create a subject                     |
| DELETE | /api/subjects/:id                   | —                    | Delete a subject and its entries     |
| GET    | /api/subjects/:id/entries           | —                    | Get `{ 'YYYY-MM-DD': hours }` map    |
| PUT    | /api/subjects/:id/entries/:date     | `{ hours }`          | Create/update the entry for a date   |
| DELETE | /api/subjects/:id/entries/:date     | —                    | Remove the entry for a date          |
| GET    | /api/health                         | —                    | Health check                         |

## Data model

- `subjects` — one row per practice subject (Piano, Java, etc).
- `practice_entries` — one row per (subject, date) with the hours logged;
  a unique constraint keeps a single entry per subject per day, and deleting a
  subject cascades to its entries.
