# ticket-backend

Node/Express API with MongoDB and JWT auth. Handles auth, users, and tickets.

**Frontend (React):** [ticket-frontend](https://github.com/dsdsharma/ticket-frontend)

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file with:

   - `MONGO_URI` – MongoDB connection string
   - `JWT_ACCESS_SECRET` – secret for access tokens
   - `JWT_REFRESH_SECRET` – secret for refresh tokens
   - `JWT_ACCESS_EXPIRY` (e.g. `15m`)
   - `JWT_REFRESH_EXPIRY` (e.g. `7d`)
   - `PORT` (optional, default 3000)
   - `COOKIE_SECURE` (e.g. `false` for local dev)
   - `CORS_ORIGIN` (optional, default `http://localhost:5173`)

## Run

- **Development:** `npm run dev`
- **Build:** `npm run build`
- **Start:** `npm start`
- **Seed users:** `npm run seed`

## API

- `/auth` – login, register, logout
- `/user` – current user
- `/tickets` – ticket CRUD
- `/health` – health check
