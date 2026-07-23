import { jest } from '@jest/globals';

await jest.unstable_mockModule('../src/services/stockService.js', () => ({
  getStockDetails: jest.fn()
}));

const { default: express } = await import('express');
const { default: request } = await import('supertest');
const { default: stockRouter } = await import('../src/routes/stock.js');
const stockService = await import('../src/services/stockService.js');

describe('GET /api/stock/:symbol', () => {
  let app;

  beforeAll(() => {
    app = express();
    app.use('/api', stockRouter);
  });

  it('returns stock details for a valid symbol', async () => {
    const mockData = {
      symbol: 'RELIANCE',
      companyName: 'Reliance Industries Ltd',
      price: 2450.35,
      changePct: 1.2,
      volume: 1234567,
      marketCap: '15.2T',
      ratios: {
        PE: 22.5,
        EPS: 110.3,
        ROE: 18.2,
        DebtEquity: 0.5
      },
      fundamentals: {
        'Book Value': '123.45',
        'Dividend Yield': '0.55%'
      }
    };

    stockService.getStockDetails.mockResolvedValue(mockData);

    const response = await request(app).get('/api/stock/RELIANCE');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('data');
    expect(response.body.data).toMatchObject({
      symbol: 'RELIANCE',
      companyName: 'Reliance Industries Ltd',
      price: 2450.35,
      changePct: 1.2,
      volume: 1234567,
      marketCap: '15.2T',
      ratios: {
        PE: 22.5,
        EPS: 110.3,
        ROE: 18.2,
        DebtEquity: 0.5
      }
    });
  });
});
