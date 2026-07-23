-- Watchlist table stores user-selected NSE symbols.
CREATE TABLE IF NOT EXISTS watchlist (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  symbol VARCHAR(32) NOT NULL,
  name VARCHAR(128),
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, symbol)
);

-- Cached data table for occasional reference and admin debugging.
CREATE TABLE IF NOT EXISTS cache_entry (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  ttl_seconds INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
