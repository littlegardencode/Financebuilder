import { useEffect, useState } from 'react';
import { fetchStockDetails } from '../api/api.js';

const symbolOptions = ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'CUPID'];

function StockDashboard() {
  const [symbol, setSymbol] = useState(symbolOptions[0]);
  const [stock, setStock] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetchStockDetails(symbol);
        setStock(response.data.data);
      } catch (err) {
        setStock(null);
        setError(err.response?.data?.error || err.message || 'Failed to load stock data');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [symbol]);

  return (
    <section>
      <h2>NSE Symbol Dashboard</h2>
      <div className="watchlist-add">
        <label htmlFor="stock-symbol" style={{ color: '#94a3b8' }}>Select symbol:</label>
        <select
          id="stock-symbol"
          value={symbol}
          onChange={(e) => setSymbol(e.target.value)}
        >
          {symbolOptions.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </div>

      {loading && <p>Loading stock details...</p>}
      {error && <p style={{ color: '#ef4444' }}>{error}</p>}
      {stock && (
        <div className="stock-detail-grid">
          <article className="price-card selected">
            <h3>{stock.companyName || stock.symbol}</h3>
            <p className="price-value">{stock.price ?? 'N/A'}</p>
            <p className={`price-change ${stock.changePct >= 0 ? 'positive' : 'negative'}`}>
              {stock.changePct != null ? `${stock.changePct}%` : 'N/A'}
            </p>
            <div className="detail-row">
              <span>Volume</span>
              <strong>{stock.volume ?? 'N/A'}</strong>
            </div>
            <div className="detail-row">
              <span>Market Cap</span>
              <strong>{stock.marketCap ?? 'N/A'}</strong>
            </div>
          </article>

          <article className="price-card">
            <h4>Key Ratios</h4>
            <div className="ratio-row">
              <span>P/E</span>
              <strong>{stock.ratios?.PE ?? 'N/A'}</strong>
            </div>
            <div className="ratio-row">
              <span>EPS</span>
              <strong>{stock.ratios?.EPS ?? 'N/A'}</strong>
            </div>
            <div className="ratio-row">
              <span>ROE</span>
              <strong>{stock.ratios?.ROE ?? 'N/A'}</strong>
            </div>
            <div className="ratio-row">
              <span>Debt/Equity</span>
              <strong>{stock.ratios?.DebtEquity ?? 'N/A'}</strong>
            </div>
          </article>

          <article className="price-card">
            <h4>Fundamentals</h4>
            {Object.keys(stock.fundamentals || {}).length > 0 ? (
              Object.entries(stock.fundamentals).slice(0, 6).map(([key, value]) => (
                <div key={key} className="ratio-row">
                  <span>{key}</span>
                  <strong>{value}</strong>
                </div>
              ))
            ) : (
              <p style={{ color: '#94a3b8' }}>No fundamentals available from Screener.</p>
            )}
          </article>
        </div>
      )}
    </section>
  );
}

export default StockDashboard;
