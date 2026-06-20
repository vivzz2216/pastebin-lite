# Pastebin Lite

A minimal paste-sharing service built with Next.js (App Router), TypeScript, Prisma, and PostgreSQL.

## Features

- Create text pastes with optional TTL (time-to-live) and max-view limits.
- Each paste gets a unique URL at `/p/<id>`.
- Pastes become permanently unavailable once expired or their view limit is reached.
- Concurrent requests cannot push a paste's view count past `max_views` (enforced with a single atomic SQL `UPDATE … WHERE … RETURNING`).

## Local Setup

### Prerequisites

- Node.js ≥ 18
- A running PostgreSQL instance

### Steps

```bash
# 1. Clone and install dependencies
npm install

# 2. Copy the environment example and fill in your DATABASE_URL
cp .env.example .env          # Unix/macOS
copy .env.example .env        # Windows
# Edit .env and set DATABASE_URL to your PostgreSQL connection string

# 3. Generate the Prisma client
npx prisma generate

# 4. Apply the database schema
npx prisma migrate deploy
# (For first-time local setup you can also use: npx prisma migrate dev --name init)

# 5. Start the development server
npm run dev
```

The app will be available at [http://localhost:3000](http://localhost:3000).

## Database Setup

### Environment variable

Set `DATABASE_URL` in your `.env` file (never commit this file):

```
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
```

### Running migrations

```bash
# Create and apply a new migration (development)
npx prisma migrate dev --name <migration-name>

# Apply existing migrations (production / CI)
npx prisma migrate deploy
```

### Schema overview

| Column       | Type        | Notes                                      |
|--------------|-------------|--------------------------------------------|
| `id`         | `TEXT` PK   | nanoid-generated URL-safe identifier       |
| `content`    | `TEXT`      | Paste body                                 |
| `created_at` | `TIMESTAMP` | Set automatically on insert                |
| `expires_at` | `TIMESTAMP` | NULL = no expiry                           |
| `max_views`  | `INTEGER`   | NULL = unlimited views                     |
| `view_count` | `INTEGER`   | Atomically incremented on each successful fetch |

## Persistence Layer

All data is stored in **PostgreSQL** via **Prisma ORM**.

- **No in-memory storage** is used. The app is fully stateless and survives serverless cold-starts and restarts.
- **Connection pooling**: The Prisma client is instantiated once per process using a global singleton to avoid exhausting the PostgreSQL connection limit under Next.js hot-reloads.
- **Atomic view counting**: A single `UPDATE … WHERE … RETURNING` statement checks the view limit and increments the counter simultaneously, preventing race conditions under concurrent load without needing explicit transactions or advisory locks.
- **Migrations**: Schema changes are managed through Prisma Migrate, keeping the database schema in sync with `prisma/schema.prisma` and tracked in version control under `prisma/migrations/`.

## API Reference

### `POST /api/pastes`

Create a paste.

**Request body** (`Content-Type: application/json`):

```json
{
  "content": "Hello, world!",
  "ttl_seconds": 3600,
  "max_views": 5
}
```

**Success** (`201 Created`):

```json
{
  "id": "abc123",
  "url": "https://your-domain.com/p/abc123"
}
```

### `GET /api/pastes/:id`

Fetch a paste (increments view count).

**Success** (`200 OK`):

```json
{
  "content": "Hello, world!",
  "remaining_views": 4,
  "expires_at": "2024-01-01T00:00:00.000Z"
}
```

`remaining_views` is `null` for unlimited. `expires_at` is `null` for no TTL.

**Unavailable** (`404 Not Found`):

```json
{ "error": "Paste not found or no longer available" }
```

### `GET /api/healthz`

Check service health.

```json
{ "ok": true }
```

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the project in Vercel.
3. Set `DATABASE_URL` in the Vercel environment variables (use a connection pooler such as Supabase or Neon for best results with serverless).
4. Vercel automatically runs `next build`. Run migrations separately before or after deploying:

```bash
DATABASE_URL="..." npx prisma migrate deploy
```

## Test Mode

Set `TEST_MODE=1` in your environment to allow overriding the current time via the `x-test-now-ms` request header (Unix timestamp in milliseconds). This is used for testing TTL expiry without waiting for real time to pass.
