import express from 'express';
import { query } from '../db/index.js';

const router = express.Router();
const DEFAULT_USER_ID = 1;

router.get('/watchlist', async (req, res, next) => {
  try {
    const result = await query(
      'SELECT symbol, name, added_at FROM watchlist WHERE user_id = $1 ORDER BY added_at DESC',
      [DEFAULT_USER_ID]
    );
    res.json({ data: result.rows });
  } catch (error) {
    next(error);
  }
});

router.post('/watchlist', async (req, res, next) => {
  try {
    const { symbol, name } = req.body;
    if (!symbol) {
      return res.status(400).json({ error: 'symbol is required' });
    }
    const insert = await query(
      'INSERT INTO watchlist (user_id, symbol, name) VALUES ($1, $2, $3) RETURNING symbol, name, added_at',
      [DEFAULT_USER_ID, symbol.toUpperCase(), name || null]
    );
    res.status(201).json({ data: insert.rows[0] });
  } catch (error) {
    next(error);
  }
});

export default router;
