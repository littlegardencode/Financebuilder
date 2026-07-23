import express from 'express';
import { getPrices } from '../services/nseService.js';

const router = express.Router();

router.get('/prices', async (req, res, next) => {
  try {
    const { symbols } = req.query;
    if (!symbols) {
      return res.status(400).json({ error: 'symbols query parameter is required' });
    }
    const prices = await getPrices(symbols);
    res.json({ data: prices });
  } catch (error) {
    next(error);
  }
});

export default router;
