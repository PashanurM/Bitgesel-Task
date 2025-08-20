import React, { createContext, useCallback, useContext, useState } from 'react';

const DataContext = createContext();

export function DataProvider({ children }) {
  const [items, setItems] = useState([]);

  // Use environment variable for API URL
  const API_BASE_URL = process.env.REACT_APP_API_BASE_URL;

  // Fetch items from API, optional pagination/search
  const fetchItems = useCallback(async ({ page = 1, limit = 20, query = '' } = {}) => {
    try {
      const url = `${API_BASE_URL}/items?page=${page}&limit=${limit}&q=${encodeURIComponent(query)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const json = await res.json();

      setItems(json); // update global state
    } catch (err) {
      console.error('Error in fetchItems:', err);
      setItems([]); // clear items on error
    }
  }, [API_BASE_URL]);

  return (
    <DataContext.Provider value={{ items, setItems, fetchItems }}>
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);
