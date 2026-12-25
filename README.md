# Todo Studio

A calm, full-stack CRUD to-do app built with React, Vite, Express, MongoDB and JWT authentication.

## What is included

- Register and sign in with bcrypt-hashed passwords
- Protected, user-specific task data
- Create, read, edit, complete/uncomplete and delete tasks
- Task priorities, optional notes and due dates
- Responsive dashboard with filters, stats and empty states
- MongoDB connection health endpoint at `/api/health`

## Run it locally

1. Install Node.js 18+. You do not need to install MongoDB for local development: the app starts an embedded MongoDB automatically when `MONGODB_URI` is empty or unavailable. On the first run, `mongodb-memory-server` downloads the MongoDB binary once; later runs reuse it. The embedded database stores its data in `.mongodb-data`, so your tasks persist across restarts.
2. Open a terminal in this project folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Create an environment file by copying `.env.example` to `.env`.
5. Update `.env`:

   ```env
   PORT=5000
   MONGODB_URI=
   JWT_SECRET=use-a-long-random-secret-here
   MONGO_FALLBACK=true
   ```

   For Atlas, replace `MONGODB_URI` with the connection string from Atlas, including your database name. If you leave it blank, Todo Studio uses an embedded MongoDB instance automatically.

6. Start both the API and React development server:

   ```bash
   npm run dev
   ```

7. Open [http://localhost:5173](http://localhost:5173). The API runs at `http://localhost:5000`.

## Production-style run

```bash
npm run build
npm start
```

Then open [http://localhost:5000](http://localhost:5000). Express serves the built React app and the same MongoDB-backed API.

## Verify MongoDB is connected

With the server running, open [http://localhost:5000/api/health](http://localhost:5000/api/health). With the default local setup, you should see:

```json
{ "ok": true, "database": "embedded-mongodb" }

When using Atlas or a local MongoDB service, `database` will be `mongodb` instead.
```

## Project layout

```text
server/       Express API, auth middleware and Mongoose models
client/src/   React UI and styling
.env.example  MongoDB/JWT configuration template
```
