import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000
});

export const fetchPrices = (symbols) => api.get(`/prices?symbols=${encodeURIComponent(symbols)}`);
export const fetchNews = (symbol) => api.get(`/news?symbol=${encodeURIComponent(symbol)}`);
export const fetchReport = (symbol) => api.get(`/report?symbol=${encodeURIComponent(symbol)}`);
export const fetchStockDetails = (symbol) => api.get(`/stock/${encodeURIComponent(symbol)}`);
export const fetchWatchlist = () => api.get('/watchlist');
export const addWatchlistItem = (symbol, name) => api.post('/watchlist', { symbol, name });
