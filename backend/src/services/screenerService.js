import axios from 'axios';
import { parse } from 'node-html-parser';
import { cacheGet, cacheSet } from './cacheService.js';

const SCR_PATH = 'https://www.screener.in/company';
const USER_AGENT = process.env.SCRAPER_USER_AGENT ||
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0 Safari/537.36';

const safeText = (node) => node?.text?.trim?.() || '';

const parseTable = (table) => {
  if (!table) return [];
  const rows = table.querySelectorAll('tr');
  if (rows.length === 0) return [];

  const headers = rows[0]
    .querySelectorAll('th,td')
    .map((cell) => safeText(cell).replace(/\s+/g, ' '));

  return rows.slice(1).map((row) => {
    const cells = row.querySelectorAll('td');
    const rowObj = {};
    cells.forEach((cell, index) => {
      const heading = headers[index] || `column_${index + 1}`;
      rowObj[heading] = safeText(cell).replace(/\s+/g, ' ');
    });
    return rowObj;
  });
};

const getHeadingTables = (html, regex) => {
  const matches = [];
  const headings = html.querySelectorAll('h1, h2, h3, h4, h5, h6, strong');
  headings.forEach((heading) => {
    const text = safeText(heading);
    if (regex.test(text)) {
      let next = heading.nextElementSibling;
      while (next && next.tagName !== 'TABLE' && next.tagName !== 'DIV') {
        next = next.nextElementSibling;
      }
      if (next?.tagName === 'TABLE') {
        matches.push(next);
      } else if (next?.tagName === 'DIV') {
        const table = next.querySelector('table');
        if (table) matches.push(table);
      }
    }
  });
  return matches;
};

export const getReport = async (symbol) => {
  const cacheKey = `report:${symbol}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const url = `${SCR_PATH}/${encodeURIComponent(symbol)}/`;
  const pageResponse = await axios.get(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml,text/html'
    }
  });

  const html = parse(pageResponse.data);

  const ratios = [];
  html.querySelectorAll('.company-ratios tr, .data-table tr').forEach((row) => {
    const cells = row.querySelectorAll('td');
    if (cells.length !== 2) return;
    const key = safeText(cells[0]).replace(/\s+/g, ' ');
    const value = safeText(cells[1]).replace(/\s+/g, ' ');
    if (key && value) {
      ratios.push({ name: key, value });
    }
  });

  const annualTables = getHeadingTables(html, /Annual\s+results?|Annual/i);
  const quarterlyTables = getHeadingTables(html, /Quarterly\s+results?|Quarterly/i);
  const shareholdingTables = getHeadingTables(html, /Shareholding/i);

  const statements = {
    annual: annualTables.flatMap((table) => parseTable(table)),
    quarterly: quarterlyTables.flatMap((table) => parseTable(table))
  };

  const shareholding = shareholdingTables.flatMap((table) => parseTable(table));

  const result = {
    symbol,
    ratios: ratios.length ? ratios : [{ name: 'P/E', value: 'N/A' }, { name: 'ROE', value: 'N/A' }],
    statements,
    shareholding,
    source: 'screener'
  };

  await cacheSet(cacheKey, result, 86400);
  return result;
};
