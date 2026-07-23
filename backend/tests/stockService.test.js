import { jest } from '@jest/globals';

await jest.unstable_mockModule('axios', () => ({
  default: {
    create: jest.fn(),
    get: jest.fn()
  }
}));

await jest.unstable_mockModule('../src/services/cacheService.js', () => ({
  cacheGet: jest.fn().mockResolvedValue(null),
  cacheSet: jest.fn().mockResolvedValue(null)
}));

const { default: axios } = await import('axios');
const { getScreenerData, getStockDetails } = await import('../src/services/stockService.js');

const sampleHtml = `
<html>
  <body>
    <div class="company-name"><h1>Reliance Industries Ltd</h1></div>
    <div class="share-price">₹2,450.35</div>
    <table class="company-ratios">
      <tr><td>P/E</td><td>22.5</td></tr>
      <tr><td>P/B</td><td>3.6</td></tr>
      <tr><td>Current Ratio</td><td>1.8</td></tr>
      <tr><td>EV/EBITDA</td><td>9.7</td></tr>
      <tr><td>Dividend Yield</td><td>0.55%</td></tr>
      <tr><td>Debt/Equity</td><td>0.5</td></tr>
    </table>
    <div class="company-info-boxes">
      <div class="info-box">
        <div class="info-label">Book Value</div>
        <div class="info-value">123.45</div>
      </div>
      <div class="info-box">
        <div class="info-label">Dividend Yield</div>
        <div class="info-value">0.55%</div>
      </div>
    </div>
  </body>
</html>
`;

describe('stockService Screener parsing', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('extracts price, company name, ratios, and fundamentals from Screener HTML', async () => {
    axios.get.mockResolvedValueOnce({ data: sampleHtml });

    const data = await getScreenerData('RELIANCE');

    expect(data.companyName).toBe('Reliance Industries Ltd');
    expect(data.price).toBe(2450.35);
    expect(data.ratios['P/E']).toBe('22.5');
    expect(data.ratios['P/B']).toBe('3.6');
    expect(data.ratios['Current Ratio']).toBe('1.8');
    expect(data.ratios['EV/EBITDA']).toBe('9.7');
    expect(data.ratios['Dividend Yield']).toBe('0.55%');
    expect(data.fundamentals['Book Value']).toBe('123.45');
  });

  it('uses Screener as fallback when NSE quote request fails', async () => {
    const axiosInstanceGet = jest.fn();
    axios.create.mockReturnValue({ get: axiosInstanceGet });
    axios.get.mockResolvedValueOnce({ data: sampleHtml });

    axiosInstanceGet.mockImplementation((path) => {
      if (path === '/') {
        return Promise.resolve({ headers: { 'set-cookie': ['foo=1;'] } });
      }
      if (path.startsWith('/api/quote-equity')) {
        return Promise.reject({ response: { status: 403 }, message: 'Forbidden' });
      }
      return Promise.reject(new Error(`Unexpected axios instance request: ${path}`));
    });

    const result = await getStockDetails('RELIANCE');

    expect(result.price).toBe(2450.35);
    expect(result.companyName).toBe('Reliance Industries Ltd');
    expect(result.source.price).toBe('screener');
    expect(result.ratios.PE).toBe(22.5);
    expect(result.ratios.PB).toBe(3.6);
    expect(result.ratios.CurrentRatio).toBe(1.8);
    expect(result.ratios.EVToEBITDA).toBe(9.7);
    expect(result.fundamentals['Book Value']).toBe('123.45');
  });
});
