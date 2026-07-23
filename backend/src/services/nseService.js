import axios from 'axios';
import { cacheGet, cacheSet } from './cacheService.js';

const NSE_BASE_URL = process.env.NSE_SESSION_URL || 'https://www.nseindia.com';
const USER_AGENT = process.env.SCRAPER_USER_AGENT ||
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0 Safari/537.36';

const axiosInstance = axios.create({
  baseURL: NSE_BASE_URL,
  headers: {
    'User-Agent': USER_AGENT,
    Accept: 'application/json, text/plain, */*',
    Referer: NSE_BASE_URL
  },
  timeout: 10000
});

const backoff = async (fn, retries = 3) => {
  let attempt = 0;
  while (attempt < retries) {
    try {
      return await fn();
    } catch (error) {
      attempt += 1;
      const status = error.response?.status;
      if (attempt >= retries || ![429, 500, 502, 503, 504].includes(status)) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
    }
  }
};

const initNseSession = async () => {
  const response = await axiosInstance.get('/');
  const cookies = response.headers['set-cookie'];
  if (!cookies) return '';
  return Array.isArray(cookies)
    ? cookies.map((cookie) => cookie.split(';')[0]).join('; ')
    : String(cookies).split(';')[0];
};

const fetchQuote = async (symbol, cookieHeader) => {
  const response = await axiosInstance.get('/api/quote-equity', {
    params: { symbol },
    headers: {
      Cookie: cookieHeader,
      Referer: `${NSE_BASE_URL}/get-quotes/equity?symbol=${encodeURIComponent(symbol)}`
    }
  });

  const quote = response.data?.priceInfo || {};
  return {
    symbol,
    price: quote.lastPrice ?? null,
    change: quote.change ?? null,
    changePercent: quote.pChange ?? null,
    timestamp: new Date().toISOString(),
    source: 'nse-public'
  };
};

export const getPrices = async (symbols) => {
  const cacheKey = `prices:${symbols}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const symbolList = symbols.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
  const result = [];
  const cookieHeader = await initNseSession();

  for (const symbol of symbolList) {
    const quote = await backoff(() => fetchQuote(symbol, cookieHeader));
    result.push(quote);
  }

  await cacheSet(cacheKey, result, 30);
  return result;
};

export const getNews = async (symbol) => {
  const cacheKey = `news:${symbol}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const cookieHeader = await initNseSession();
  const response = await backoff(() => axiosInstance.get('/api/corporate-corporateAnnouncement', {
    params: { symbol, pageNo: 1, rows: 10 },
    headers: {
      Cookie: cookieHeader,
      Referer: `${NSE_BASE_URL}/market-data/company-announcements`
    }
  }));

  const rows = response.data?.data?.body || [];
  const result = rows.map((item) => ({
    title: item.title || item.announcementTitle || 'NSE Announcement',
    source: item.source || 'NSE Announcements',
    url: item.announcementUrl || item.announcementUrlHtml || `${NSE_BASE_URL}/company-information?symbol=${encodeURIComponent(symbol)}`,
    publishedAt: item.announcementDate || item.date || new Date().toISOString()
  }));

  await cacheSet(cacheKey, result, 600);
  return result;
};
