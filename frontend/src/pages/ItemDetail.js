import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || '/api';

function ItemDetail() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true; // cancellation flag

    fetch(`${API_BASE_URL}/items/${id}`)
      .then(res => res.ok ? res.json() : Promise.reject(res))
      .then(data => { if (active) setItem(data); })
      .catch(() => navigate('/')); // redirect if error

    return () => { active = false; };
  }, [id, navigate]);

  if (!item) return <p>Loading...</p>;

  return (
    <div style={{ padding: 16 }}>
      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        style={{
          marginBottom: 16,
          padding: '6px 12px',
          borderRadius: 4,
          border: '1px solid #ccc',
          backgroundColor: '#f0f0f0',
          cursor: 'pointer'
        }}
      >
        Back
      </button>

      <h2>{item.name}</h2>
      <p><strong>Category:</strong> {item.category}</p>
      <p><strong>Price:</strong> ${item.price}</p>
    </div>
  );
}

export default ItemDetail;
