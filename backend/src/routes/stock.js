import express from 'express';
import { getStockDetails } from '../services/stockService.js';

const router = express.Router();

router.get('/stock/:symbol', async (req, res, next) => {
  try {
    const { symbol } = req.params;
    if (!symbol) {
      return res.status(400).json({ error: 'Stock symbol is required' });
    }

    const data = await getStockDetails(symbol);
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

export default router;
