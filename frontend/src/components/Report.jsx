import { useState, useEffect } from 'react';
import { fetchReport } from '../api/api.js';
import { useStock } from '../contexts/StockContext.jsx';

function Report() {
  const { selectedSymbol } = useStock();
  const [symbol, setSymbol] = useState(selectedSymbol || 'RELIANCE');
  const [report, setReport] = useState(null);

  const loadReport = async (sym) => {
    const response = await fetchReport(sym);
    setReport(response.data.data);
  };

  useEffect(() => {
    if (selectedSymbol) {
      setSymbol(selectedSymbol);
      loadReport(selectedSymbol).catch(console.error);
    }
  }, [selectedSymbol]);

  return (
    <section>
      <h2>Report</h2>
      <div className="report-controls">
        <input
          value={symbol}
          onChange={(e) => setSymbol(e.target.value.toUpperCase())}
          placeholder="Enter NSE symbol"
        />
        <button onClick={loadReport}>Load Report</button>
      </div>
      {!selectedSymbol && <p style={{ color: '#94a3b8' }}>Select a stock tile on the Dashboard to view the report.</p>}
      {report ? (
        <div className="report-summary">
          <h3>{report.symbol} Financial Report</h3>
          <div className="ratio-grid">
            {report.ratios.map((ratio) => (
              <div key={ratio.name} className="ratio-card">
                <strong>{ratio.name}</strong>
                <span>{ratio.value}</span>
              </div>
            ))}
          </div>
          <p>Annual and quarterly statements are displayed here.</p>
        </div>
      ) : (
        <p>Enter a symbol and click load to view the financial report.</p>
      )}
    </section>
  );
}

export default Report;
