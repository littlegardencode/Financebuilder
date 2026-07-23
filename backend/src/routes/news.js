import express from 'express';
import { getNews } from '../services/nseService.js';

const router = express.Router();

router.get('/news', async (req, res, next) => {
  try {
    const { symbol } = req.query;
    if (!symbol) {
      return res.status(400).json({ error: 'symbol query parameter is required' });
    }
    const news = await getNews(symbol);
    res.json({ data: news });
  } catch (error) {
    next(error);
  }
});

export default router;
