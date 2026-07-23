import React, { createContext, useContext, useState } from 'react';

const StockContext = createContext(null);

export const StockProvider = ({ children }) => {
  const [selectedSymbol, setSelectedSymbol] = useState(null);
  return (
    <StockContext.Provider value={{ selectedSymbol, setSelectedSymbol }}>
      {children}
    </StockContext.Provider>
  );
};

export const useStock = () => {
  const ctx = useContext(StockContext);
  if (!ctx) throw new Error('useStock must be used within StockProvider');
  return ctx;
};

export default StockContext;
