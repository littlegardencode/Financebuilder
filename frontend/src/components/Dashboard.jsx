import { useEffect, useState } from 'react';
import { fetchPrices, fetchWatchlist, addWatchlistItem } from '../api/api.js';
import { useStock } from '../contexts/StockContext.jsx';

const sampleSymbols = ['RELIANCE', 'TCS', 'INFY'];

function Dashboard() {
  const [watchlist, setWatchlist] = useState([]);
  const [prices, setPrices] = useState([]);
  const [symbolInput, setSymbolInput] = useState('');
  const [hovered, setHovered] = useState(null);
  const { selectedSymbol, setSelectedSymbol } = useStock();

  useEffect(() => {
    const loadWatchlist = async () => {
      const response = await fetchWatchlist();
      setWatchlist(response.data.data);
    };
    loadWatchlist();
  }, []);

  useEffect(() => {
    const symbols = watchlist.map((item) => item.symbol).join(',') || sampleSymbols.join(',');
    if (!symbols) return;
    fetchPrices(symbols).then((response) => setPrices(response.data.data)).catch(console.error);
  }, [watchlist]);

  const handleAdd = async () => {
    if (!symbolInput) return;
    await addWatchlistItem(symbolInput.trim().toUpperCase());
    setSymbolInput('');
    const response = await fetchWatchlist();
    setWatchlist(response.data.data);
  };

  return (
    <section>
      <h2>Dashboard</h2>
      <div className="watchlist-add">
        <input
          value={symbolInput}
          onChange={(e) => setSymbolInput(e.target.value)}
          placeholder="Add NSE symbol"
        />
        <button onClick={handleAdd}>Add</button>
      </div>
      <div className="price-grid">
        {prices.map((item) => (
          <article
            key={item.symbol}
            className={`price-card ${selectedSymbol === item.symbol ? 'selected' : ''}`}
            onMouseEnter={() => setHovered(item.symbol)}
            onMouseLeave={() => setHovered(null)}
            onClick={() => setSelectedSymbol(item.symbol)}
            style={{ cursor: 'pointer' }}
          >
            <h3>{item.symbol}</h3>
            <p className="price-value">{item.price ?? 'Loading...'}</p>
            <p className={`price-change ${item.change >= 0 ? 'positive' : 'negative'}`}>
              {item.change ?? '--'}
            </p>
            <small>{item.timestamp}</small>
            {hovered === item.symbol && (
              <div className="hover-tip">Click to view news & report</div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

export default Dashboard;
