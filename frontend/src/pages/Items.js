import React, { useEffect, useState, useRef } from 'react';
import { useData } from '../state/DataContext';
import { Link } from 'react-router-dom';
import { FixedSizeList as List } from 'react-window';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || '/api';

function Items() {
  const { items, setItems } = useData();
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [query, setQuery] = useState('');
  const [totalItems, setTotalItems] = useState(0); // track total items for pagination

  const debounceRef = useRef(null); // store debounce timer

  // modal state for adding new item
  const [showModal, setShowModal] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  // Fetch items from backend with optional pagination & search query
  const fetchItems = async ({ page = 1, limit = 20, query = '' } = {}) => {
    try {
      const url = `${API_BASE_URL}/items?page=${page}&limit=${limit}&q=${encodeURIComponent(query)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();

      // Expect server to return { items, total } for pagination
      setItems(data.items || data);
      setTotalItems(data.total || (data.length || 0));

      return data;
    } catch (err) {
      console.error('Error in fetchItems:', err);
      setItems([]);
      setTotalItems(0);
      return [];
    }
  };

  // Effect: load items whenever page, limit, or query changes
  useEffect(() => {
    let active = true;

    const loadItems = async () => {
      setLoading(true);
      if (active) await fetchItems({ page, limit, query });
      setLoading(false);
    };

    // Debounce search requests (wait 300ms after typing stops)
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(loadItems, 300);

    return () => {
      active = false;
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [page, limit, query]);

  // function to handle adding new item
  const handleAddItem = async () => {
    if (!newItemName.trim()) {
      setError('Item name is required');
      return;
    }
    try {
      setAdding(true);
      setError('');

      const payload = {
        name: newItemName.trim(),
        category: newCategory.trim() || null,
        price: newPrice !== '' ? parseFloat(newPrice) : null
      };

      const res = await fetch(`${API_BASE_URL}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const created = await res.json();

      // Optimistically update list without re-fetch
      setItems(prev => [created, ...prev]);
      setTotalItems(prev => prev + 1);

      setShowModal(false);
      setNewItemName('');
      setNewCategory('');
      setNewPrice('');
    } catch (err) {
      console.error('Error adding item:', err);
      setError('Failed to add item. Please try again.');
    } finally {
      setAdding(false);
    }
  };

  // Loading skeleton
  if (loading) return (
    <div style={{ padding: '10px' }}>
      {[...Array(limit)].map((_, i) => (
        <div
          key={i}
          style={{
            height: '35px',
            backgroundColor: '#e0e0e0',
            marginBottom: '5px',
            borderRadius: '4px',
            animation: 'pulse 1.5s infinite'
          }}
        />
      ))}
      <style>
        {`@keyframes pulse {
            0% { opacity: 1; }
            50% { opacity: 0.4; }
            100% { opacity: 1; }
          }`}
      </style>
    </div>
  );

  // No items found
  if (!items.length) return (
    <div style={{ padding: '10px', textAlign: 'center' }}>
      <p style={{ fontStyle: 'italic', color: '#555' }}>No items found.</p>
      <button
        onClick={() => setShowModal(true)}
        style={{
          padding: '8px 16px',
          borderRadius: '4px',
          border: '1px solid #ccc',
          backgroundColor: '#fff',
          cursor: 'pointer',
          marginTop: '10px'
        }}
      >
        + Add Item
      </button>
      {showModal && (
        <Modal
          newItemName={newItemName}
          setNewItemName={setNewItemName}
          newCategory={newCategory}
          setNewCategory={setNewCategory}
          newPrice={newPrice}
          setNewPrice={setNewPrice}
          adding={adding}
          error={error}
          onClose={() => setShowModal(false)}
          onSubmit={handleAddItem}
        />
      )}
    </div>
  );

  // Render each row for react-window
  const Row = ({ index, style }) => (
    <div
      style={{
        ...style,
        display: 'flex',
        alignItems: 'center',
        padding: '0 10px',
        borderBottom: '1px solid #ddd',
        backgroundColor: index % 2 === 0 ? '#fafafa' : '#fff'
      }}
      key={items[index].id}
    >
      <Link
        to={'/items/' + items[index].id}
        style={{ textDecoration: 'none', color: '#333', width: '100%', padding: '5px 0' }}
      >
        {items[index].name}
      </Link>
    </div>
  );

  return (
    <div style={{ padding: '10px', maxWidth: '600px', margin: '0 auto' }}>
      {/* Search input */}
      <input
        type="text"
        placeholder="Search items..."
        value={query}
        onChange={e => {
          setQuery(e.target.value);
          setPage(1); // reset page when searching
        }}
        style={{ marginBottom: '10px', padding: '8px', width: '100%', borderRadius: '4px', border: '1px solid #ccc' }}
        aria-label="Search items"
      />

      {/* Add button */}
      <button
        onClick={() => setShowModal(true)}
        style={{
          padding: '8px 16px',
          borderRadius: '4px',
          border: '1px solid #ccc',
          backgroundColor: '#fff',
          cursor: 'pointer',
          marginBottom: '10px'
        }}
      >
        + Add Item
      </button>

      {/* Items list */}
      <List
        height={400}
        itemCount={items.length}
        itemSize={40}
        width="100%"
      >
        {Row}
      </List>

      {/* Pagination */}
      <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'center', gap: '10px' }}>
        <button
          onClick={() => setPage(p => Math.max(p - 1, 1))}
          disabled={page === 1}
          style={{
            padding: '6px 12px',
            borderRadius: '4px',
            border: '1px solid #ccc',
            backgroundColor: page === 1 ? '#f0f0f0' : '#fff',
            cursor: page === 1 ? 'not-allowed' : 'pointer'
          }}
        >
          Prev
        </button>

        <span style={{ lineHeight: '32px' }}>Page {page}</span>

        <button
          onClick={() => setPage(p => p + 1)}
          disabled={page * limit >= totalItems}
          style={{
            padding: '6px 12px',
            borderRadius: '4px',
            border: '1px solid #ccc',
            backgroundColor: page * limit >= totalItems ? '#f0f0f0' : '#fff',
            cursor: page * limit >= totalItems ? 'not-allowed' : 'pointer'
          }}
        >
          Next
        </button>
      </div>

      {/* Modal */}
      {showModal && (
        <Modal
          newItemName={newItemName}
          setNewItemName={setNewItemName}
          newCategory={newCategory}
          setNewCategory={setNewCategory}
          newPrice={newPrice}
          setNewPrice={setNewPrice}
          adding={adding}
          error={error}
          onClose={() => setShowModal(false)}
          onSubmit={handleAddItem}
        />
      )}
    </div>
  );
}

// simple modal component
function Modal({ newItemName, setNewItemName, newCategory, setNewCategory, newPrice, setNewPrice, adding, error, onClose, onSubmit }) {
  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
      backgroundColor: 'rgba(0,0,0,0.3)', display: 'flex',
      justifyContent: 'center', alignItems: 'center'
    }}>
      <div style={{ background: '#fff', padding: '20px', borderRadius: '6px', minWidth: '300px' }}>
        <h3>Add New Item</h3>

        <input
          type="text"
          value={newItemName}
          onChange={e => setNewItemName(e.target.value)}
          placeholder="Item name"
          style={{ padding: '8px', width: '100%', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '4px' }}
        />

        <input
          type="text"
          value={newCategory}
          onChange={e => setNewCategory(e.target.value)}
          placeholder="Category"
          style={{ padding: '8px', width: '100%', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '4px' }}
        />

        <input
          type="number"
          value={newPrice}
          onChange={e => setNewPrice(e.target.value)}
          placeholder="Price"
          step="0.01"
          style={{ padding: '8px', width: '100%', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '4px' }}
        />

        {error && <p style={{ color: 'red', marginBottom: '10px' }}>{error}</p>}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button onClick={onClose} style={{ padding: '6px 12px' }}>Cancel</button>
          <button
            onClick={onSubmit}
            disabled={adding}
            style={{
              padding: '6px 12px',
              backgroundColor: '#007bff',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: adding ? 'not-allowed' : 'pointer'
            }}
          >
            {adding ? 'Adding...' : 'Add'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default Items;
