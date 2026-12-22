# URL Shortener

A URL shortener built with Node.js, TypeScript, Express and MySQL. It creates short links, redirects them through an in-memory LRU cache, and counts clicks in batches.

I built it to learn the system design behind URL shorteners, so the base62 encoder and the LRU cache are written from scratch.

## Architecture

```mermaid
flowchart LR
    Client([Client]) --> App[Express app]
    App -->|POST /api/shorten| Shortening[Shortening service]
    App -->|GET /:code| Redirection[Redirection service]
    Shortening --> DB[(MySQL)]
    Redirection -->|1. look up| Cache[(LRU cache)]
    Redirection -->|2. on a miss| DB
    Redirection -->|count click| Counter[Click counter]
    Counter -->|flush every 5 s| DB
```

The services are modules in a single Express app:

```
src/
  server.ts       Creates the table, starts the server and the flush timer
  app.ts          Express app: routes, 404 handler and error handler
  shortening/     POST /api/shorten and URL validation
  redirection/    GET /:code and the cached link lookup
  analytics/      In-memory click counter and batched writes
  cache/          LRU cache
  db/             Connection pool, table definition and queries
  utils/          Base62 encoder
```

## Getting started

You need [Node.js 24](https://nodejs.org) and [Docker](https://www.docker.com).

1. Install the dependencies:

   ```
   npm install
   ```

2. Create your `.env` file. The defaults match `docker-compose.yml`:

   ```
   cp .env.example .env
   ```

3. Start MySQL, and give it a few seconds to accept connections:

   ```
   docker compose up -d
   ```

4. Start the server:

   ```
   npm run dev
   ```

The server runs at `http://localhost:3000` and creates its table on first start. Node runs the TypeScript files directly, so there is no build step.

| Script | What it does |
|---|---|
| `npm run dev` | Starts the server and restarts it when a file changes |
| `npm start` | Starts the server |
| `npm run typecheck` | Checks types with `tsc` |

### Configuration

| Variable | Default | Purpose |
|---|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | See `.env.example` | MySQL connection |
| `PORT` | `3000` | Port the server listens on |
| `BASE_URL` | `http://localhost:3000` | Address used in the short links it returns |

## API

### `POST /api/shorten`

Creates a short link.

```bash
curl -X POST http://localhost:3000/api/shorten \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com/some/long/path"}'
```

In Windows PowerShell:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/shorten -ContentType 'application/json' -Body '{"url":"https://example.com/some/long/path"}'
```

Response:

```json
{
  "code": "1",
  "shortUrl": "http://localhost:3000/1",
  "longUrl": "https://example.com/some/long/path"
}
```

| Status | Meaning |
|---|---|
| `201` | Link created |
| `400` | Malformed JSON, or the URL is missing, invalid, not `http`/`https`, or longer than 2048 characters |

### `GET /:code`

Redirects to the original URL.

| Status | Meaning |
|---|---|
| `302` | Redirect to the original URL |
| `404` | No link has this code |
| `410` | The link's `expires_at` time has passed |

### `GET /health`

Returns `{"ok":true}` when the server is running.

## Database

One table, `short_urls`:

| Column | Type | Notes |
|---|---|---|
| `id` | `BIGINT UNSIGNED` | Auto-increment primary key, and the number behind each code |
| `code` | `VARCHAR(16)` | Unique and case-sensitive |
| `long_url` | `VARCHAR(2048)` | The original URL |
| `user_id` | `VARCHAR(64)` | Optional owner |
| `created_at` | `DATETIME` | Set automatically |
| `expires_at` | `DATETIME` | `NULL` means the link never expires |
| `used_count` | `BIGINT UNSIGNED` | Number of clicks saved so far |

## Design decisions

**Short codes are base62-encoded IDs.** Every row has a unique ID and every ID has exactly one base62 form, so codes can't collide. Six characters cover about 57 billion links. The trade-off is that codes are sequential, so they can be guessed.

**Inserting a link takes a transaction.** The code depends on the ID, which only exists after the insert. The insert and the update that sets the code are committed together, so a failure never leaves a row without a code.

**The `code` column uses the `ascii_bin` collation.** MySQL's default collation ignores case, which would treat `aB` and `AB` as the same code.

**Redirects use 302 instead of 301.** Browsers can cache a 301 and skip the server on later visits, which would hide clicks and keep expired links working.

**Lookups are cache-aside with LRU eviction.** The redirect checks an in-memory cache of 10,000 links and queries MySQL only on a miss. The cache is a hash map plus a doubly linked list, so reads and writes are O(1) on average. Expiry is checked after the lookup, so a cached link still expires on time. The trade-off is that a link edited directly in MySQL stays stale until it is evicted or the server restarts.

**Clicks are counted in memory and written in batches.** Every 5 seconds, all pending counts are saved in one transaction, so a popular link costs one update per flush instead of one per click. If a save fails, the counts are kept and retried on the next flush. The trade-off is that stopping the server loses any clicks since the last flush.
