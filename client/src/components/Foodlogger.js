import React, { useState, useEffect } from 'react';
import { foodAPI, logAPI } from '../services/api';

function FoodLogger() {
  const [foods, setFoods] = useState([]);
  const [selectedFood, setSelectedFood] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchFoods();
  }, [search]);

  const fetchFoods = async () => {
    try {
      const response = await foodAPI.getAllFoods(search);
      setFoods(response.data);
    } catch (err) {
      console.error('Error fetching foods:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFood) {
      setMessage({ type: 'error', text: 'Please select a food' });
      return;
    }

    setLoading(true);
    try {
      await logAPI.createLog(selectedFood, quantity, notes);
      setMessage({ type: 'success', text: 'Food logged successfully!' });
      setSelectedFood('');
      setQuantity(1);
      setNotes('');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.error || 'Error logging food',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <form onSubmit={handleSubmit}>
        <h2>Log Food</h2>

        {message && (
          <div className={message.type === 'error' ? 'error' : 'success'}>
            {message.text}
          </div>
        )}

        <div>
          <label>Search Food</label>
          <input
            type="text"
            placeholder="e.g., banana, chicken..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div>
          <label>Select Food</label>
          <select
            value={selectedFood}
            onChange={(e) => setSelectedFood(e.target.value)}
            required
          >
            <option value="">Choose a food...</option>
            {foods.map((food) => (
              <option key={food._id} value={food._id}>
                {food.name} - {food.calories} cal/{food.servingSize}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>Quantity (servings)</label>
          <input
            type="number"
            min="0.1"
            step="0.1"
            value={quantity}
            onChange={(e) => setQuantity(parseFloat(e.target.value))}
            required
          />
        </div>

        <div>
          <label>Notes (optional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., with peanut butter..."
            rows="3"
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Logging...' : 'Log Food'}
        </button>
      </form>
    </div>
  );
}

export default FoodLogger;