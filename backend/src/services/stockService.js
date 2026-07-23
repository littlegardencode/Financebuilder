import axios from 'axios';
import { parse } from 'node-html-parser';
import { cacheGet, cacheSet } from './cacheService.js';

const NSE_BASE_URL = process.env.NSE_SESSION_URL || 'https://www.nseindia.com';
const USER_AGENT = process.env.SCRAPER_USER_AGENT ||
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0 Safari/537.36';

const NSE_DEFAULT_HEADERS = {
  'User-Agent': USER_AGENT,
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Cache-Control': 'no-cache',
  Pragma: 'no-cache',
  DNT: '1',
  Referer: NSE_BASE_URL,
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'same-origin',
  'Sec-Fetch-User': '?1',
  'Upgrade-Insecure-Requests': '1',
  'sec-ch-ua': '"Chromium";v="140", "Google Chrome";v="140", "Not A Brand";v="8"',
  'sec-ch-ua-mobile': '?0',
  'sec-ch-ua-platform': '"Windows"'
};

const createNseClient = () => axios.create({
  baseURL: NSE_BASE_URL,
  headers: NSE_DEFAULT_HEADERS,
  timeout: 15000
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
  try {
    const client = createNseClient();
    const response = await client.get('/', {
      headers: {
        ...NSE_DEFAULT_HEADERS,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8'
      }
    });

    const cookies = response.headers['set-cookie'];
    if (!cookies) return '';
    return Array.isArray(cookies)
      ? cookies.map((cookie) => cookie.split(';')[0]).join('; ')
      : String(cookies).split(';')[0];
  } catch (error) {
    console.warn('NSE session init failed:', error.response?.status || error.message);
    return '';
  }
};

const safeText = (node) => node?.text?.trim?.() || '';

const parseNumericValue = (raw) => {
  if (!raw) return null;
  const cleaned = String(raw).replace(/[₹,%]/g, '').replace(/,/g, '').trim();
  const parsed = parseFloat(cleaned);
  return Number.isNaN(parsed) ? null : parsed;
};

const parsePriceFromScreener = (html) => {
  const selectors = [
    '.company-info .value',
    '.share-price',
    '.price',
    '.company-details .price',
    '.company-name + .price',
    '.company-title .price'
  ];

  for (const selector of selectors) {
    const node = html.querySelector(selector);
    if (node) {
      const value = safeText(node);
      const parsed = parseNumericValue(value);
      if (parsed !== null) return parsed;
    }
  }

  const textMatch = html.text.match(/₹\s*([\d,]+(?:\.\d+)?)/);
  return textMatch ? parseNumericValue(textMatch[1]) : null;
};

const parseCompanyFromScreener = (html) => {
  const titleSelectors = ['.company-name', '.company-header h1', 'h1'];
  for (const selector of titleSelectors) {
    const node = html.querySelector(selector);
    if (node) {
      const name = safeText(node);
      if (name) return name;
    }
  }
  return null;
};

const parseRatiosFromScreener = (html) => {
  const ratioRows = html.querySelectorAll('.company-ratios tr, .data-table tr');
  const ratios = {};
  ratioRows.forEach((row) => {
    const cells = row.querySelectorAll('td');
    if (cells.length !== 2) return;
    const label = safeText(cells[0]).replace(/\s+/g, ' ');
    const value = safeText(cells[1]).replace(/\s+/g, ' ');
    if (label && value) {
      ratios[label] = value;
    }
  });
  return ratios;
};

const parseFundamentalsFromScreener = (html) => {
  const fundamentals = {};
  html.querySelectorAll('.company-info-boxes .info-box').forEach((box) => {
    const label = safeText(box.querySelector('.info-label'));
    const value = safeText(box.querySelector('.info-value'));
    if (label && value) {
      fundamentals[label] = value;
    }
  });
  return fundamentals;
};

export const getScreenerData = async (symbol) => {
  const url = `https://www.screener.in/company/${encodeURIComponent(symbol)}/`;
  const response = await axios.get(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      Referer: 'https://www.screener.in/',
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache'
    }
  });
  const html = parse(response.data);
  return {
    companyName: parseCompanyFromScreener(html),
    price: parsePriceFromScreener(html),
    ratios: parseRatiosFromScreener(html),
    fundamentals: parseFundamentalsFromScreener(html)
  };
};

const getNseQuote = async (symbol, cookieHeader) => {
  const client = createNseClient();
  const response = await client.get('/api/quote-equity', {
    params: { symbol },
    headers: {
      ...NSE_DEFAULT_HEADERS,
      Cookie: cookieHeader,
      Accept: 'application/json, text/plain, */*',
      Referer: `${NSE_BASE_URL}/get-quotes/equity?symbol=${encodeURIComponent(symbol)}`
    }
  });

  const priceInfo = response.data?.priceInfo || {};
  return {
    symbol,
    price: priceInfo.lastPrice ?? null,
    changePct: priceInfo.pChange ?? null,
    volume: priceInfo.totalTradedVolume ?? null,
    marketCap: priceInfo.marketCap ?? null,
    companyName: priceInfo.companyName || null
  };
};

export const getStockDetails = async (symbol) => {
  const normalized = symbol.trim().toUpperCase();
  const cacheKey = `stock:${normalized}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  let cookieHeader = '';
  let quote = { symbol: normalized, price: null, changePct: null, volume: null, marketCap: null, companyName: null };
  let priceSource = 'nse';

  try {
    cookieHeader = await initNseSession();
    quote = await backoff(() => getNseQuote(normalized, cookieHeader));
  } catch (err) {
    console.warn(`NSE quote fetch failed for ${normalized}, falling back to Screener`, err.response?.status || err.message);
    priceSource = 'screener';
  }

  let screenerData = { price: null, companyName: null, ratios: {}, fundamentals: {} };
  try {
    screenerData = await getScreenerData(normalized);
  } catch (error) {
    console.warn(`Screener fetch failed for ${normalized}`, error.message);
  }

  if (!quote.price && screenerData.price !== null) {
    quote.price = screenerData.price;
    priceSource = 'screener';
  }

  if (!quote.companyName && screenerData.companyName) {
    quote.companyName = screenerData.companyName;
  }

  const parsedRatios = {
    PE: parseNumericValue(screenerData.ratios['P/E'] || screenerData.ratios['P/E (TTM)'] || screenerData.ratios['P/E Ratio'] || screenerData.ratios['PE'] || null),
    PB: parseNumericValue(screenerData.ratios['P/B'] || screenerData.ratios['P/B (TTM)'] || screenerData.ratios['PB Ratio'] || screenerData.ratios['P/B Ratio'] || null),
    EPS: parseNumericValue(screenerData.ratios['EPS'] || screenerData.ratios['EPS (TTM)'] || screenerData.ratios['Earnings Per Share'] || null),
    ROE: parseNumericValue(screenerData.ratios['ROE'] || screenerData.ratios['Return on Equity'] || null),
    CurrentRatio: parseNumericValue(screenerData.ratios['Current Ratio'] || screenerData.ratios['Current'] || null),
    QuickRatio: parseNumericValue(screenerData.ratios['Quick Ratio'] || screenerData.ratios['Quick'] || null),
    DebtEquity: parseNumericValue(screenerData.ratios['Debt/Equity'] || screenerData.ratios['Debt to Equity'] || screenerData.ratios['Debt Equity'] || null),
    DividendYield: parseNumericValue(screenerData.ratios['Dividend Yield'] || screenerData.ratios['Dividend yield'] || screenerData.ratios['Yield'] || null),
    EVToEBITDA: parseNumericValue(screenerData.ratios['EV/EBITDA'] || screenerData.ratios['EV to EBITDA'] || null)
  };

  const result = {
    symbol: normalized,
    companyName: quote.companyName || normalized,
    price: quote.price,
    changePct: quote.changePct,
    volume: quote.volume,
    marketCap: quote.marketCap,
    ratios: parsedRatios,
    fundamentals: screenerData.fundamentals,
    source: {
      price: priceSource,
      ratios: 'screener'
    }
  };

  await cacheSet(cacheKey, result, 30);
  return result;
};
