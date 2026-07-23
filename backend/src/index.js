import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import pricesRouter from './routes/prices.js';
import newsRouter from './routes/news.js';
import reportRouter from './routes/report.js';
import stockRouter from './routes/stock.js';
import watchlistRouter from './routes/watchlist.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';

dotenv.config();

const app = express();
const port = process.env.PORT || 4000;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(apiRateLimiter);

app.use('/api', pricesRouter);
app.use('/api', newsRouter);
app.use('/api', reportRouter);
app.use('/api', stockRouter);
app.use('/api', watchlistRouter);

app.get(['/health', '/api/health'], (req, res) => res.json({ status: 'ok' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

app.listen(port, () => {
  console.log(`Backend listening on port ${port}`);
});
