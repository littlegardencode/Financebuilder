import { jest } from '@jest/globals';

await jest.unstable_mockModule('../src/services/nseService.js', () => ({
  getPrices: jest.fn()
}));

const { default: express } = await import('express');
const { default: request } = await import('supertest');
const { default: pricesRouter } = await import('../src/routes/prices.js');
const nseService = await import('../src/services/nseService.js');

const app = express();
app.use('/api', pricesRouter);

describe('GET /api/prices', () => {
  it('returns 400 when symbols are missing', async () => {
    const response = await request(app).get('/api/prices');
    expect(response.status).toBe(400);
    expect(response.body.error).toBe('symbols query parameter is required');
  });

  it('returns price objects for valid symbols', async () => {
    const mockPrices = [
      { symbol: 'RELIANCE', price: 2450.35 },
      { symbol: 'TCS', price: 3320.10 }
    ];
    nseService.getPrices.mockResolvedValue(mockPrices);

    const response = await request(app).get('/api/prices?symbols=RELIANCE,TCS');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data).toEqual(expect.arrayContaining(mockPrices));
  });
});
