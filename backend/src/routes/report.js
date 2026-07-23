import express from 'express';
import { getReport } from '../services/screenerService.js';

const router = express.Router();

router.get('/report', async (req, res, next) => {
  try {
    const { symbol } = req.query;
    if (!symbol) {
      return res.status(400).json({ error: 'symbol query parameter is required' });
    }
    const report = await getReport(symbol);
    res.json({ data: report });
  } catch (error) {
    next(error);
  }
});

export default router;
