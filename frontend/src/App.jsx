import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import Dashboard from './components/Dashboard.jsx';
import News from './components/News.jsx';
import Report from './components/Report.jsx';
import StockDashboard from './components/StockDashboard.jsx';
import { StockProvider } from './contexts/StockContext.jsx';

function App() {
  return (
    <StockProvider>
      <BrowserRouter>
        <div className="app-shell">
          <header className="app-header">
            <h1>NSE Financial Dashboard</h1>
            <nav>
              <NavLink to="/" end>Stock Dashboard</NavLink>
              <NavLink to="/dashboard">Watchlist</NavLink>
              <NavLink to="/news">News</NavLink>
              <NavLink to="/report">Report</NavLink>
            </nav>
          </header>
          <main className="app-content">
            <Routes>
              <Route path="/" element={<StockDashboard />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/news" element={<News />} />
              <Route path="/report" element={<Report />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </StockProvider>
  );
}

export default App;
