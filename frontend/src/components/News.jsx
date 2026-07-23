import { useEffect, useState } from 'react';
import { fetchNews, fetchWatchlist } from '../api/api.js';
import { useStock } from '../contexts/StockContext.jsx';

function News() {
  const { selectedSymbol } = useStock();
  const [symbol, setSymbol] = useState(selectedSymbol || 'RELIANCE');
  const [news, setNews] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    fetchWatchlist().then((response) => setWatchlist(response.data.data)).catch(console.error);
  }, []);

  useEffect(() => {
    const active = selectedSymbol || symbol;
    if (!active) return;
    fetchNews(active).then((response) => setNews(response.data.data)).catch(console.error);
  }, [selectedSymbol, symbol]);

  const filteredNews = news.filter((item) =>
    item.title.toLowerCase().includes(keyword.toLowerCase())
  );

  return (
    <section>
      <h2>News</h2>
      {!selectedSymbol && (
        <p style={{ color: '#94a3b8' }}>Select a stock tile on the Dashboard to view news.</p>
      )}
      <div className="news-filters">
        <select value={selectedSymbol || symbol} onChange={(e) => setSymbol(e.target.value)}>
          {[...watchlist.map((item) => item.symbol), 'RELIANCE', 'TCS']
            .filter(Boolean)
            .map((sym) => (
              <option key={sym} value={sym}>{sym}</option>
            ))}
        </select>
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Search news keyword"
        />
      </div>
      <div className="news-list">
        {selectedSymbol && filteredNews.map((item) => (
          <article key={item.url} className="news-item">
            <a href={item.url} target="_blank" rel="noreferrer">
              <h3>{item.title}</h3>
            </a>
            <div className="news-meta">
              <span>{item.source}</span>
              <time>{new Date(item.publishedAt).toLocaleString()}</time>
            </div>
            <p className="news-summary">Summary placeholder generated server-side.</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default News;
