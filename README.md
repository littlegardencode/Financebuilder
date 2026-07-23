# NSE Financial Dashboard

Production-ready scaffold for an NSE stock watchlist dashboard with live prices, news, and financial reports.

## Features

- Node.js + Express backend
- React + Vite frontend
- Postgres persistent storage
- Redis caching with TTLs
- NSE public endpoints + Screener.in scraping fallback
- Docker Compose local development
- Jest unit tests
- GitHub Actions CI workflow

## Local setup

1. Install dependencies:
   ```bash
   npm run bootstrap
   ```
2. Copy sample env and configure:
   ```bash
   cp backend/.env.example backend/.env
   ```
3. Start services locally:
   ```bash
   npm run dev
   ```

> Tip: `npm start` is an alias for the same workspace dev workflow.

Alternatively run each service separately:

```bash
npm run backend
```

```bash
npm run frontend
```

Docker Compose is still available if you have Docker installed:

```bash
npm run docker
```

## API endpoints

- `GET /api/prices?symbols=RELIANCE,TCS`
- `GET /api/news?symbol=RELIANCE`
- `GET /api/report?symbol=RELIANCE`
- `POST /api/watchlist`
- `GET /api/watchlist`

## Data sources

- Primary price source: NSE public endpoints with cookie + header session initialization
- Secondary financial report source: Screener.in scraping fallback
- News summarization is performed server-side via open-source summarizer logic

## Legal and compliance

- Store credentials in environment variables only
- Sanitize scraped HTML and respect robots.txt
- Use server-side rate limiting and retry/backoff for 429/5xx responses
- Review NSE and Screener.in terms of service before production scraping

## Testing

Run:
```bash
cd backend && npm test
```
