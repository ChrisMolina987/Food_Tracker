import React, { useState, useEffect } from 'react';
import { logAPI, goalsAPI } from '../services/api';

function Dashboard() {
  const [logs, setLogs] = useState([]);
  const [goals, setGoals] = useState([]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFats: 0,
  });

  useEffect(() => {
    fetchDailyData();
    fetchGoals();
  }, [date]);

  const fetchDailyData = async () => {
    try {
      setLoading(true);
      const response = await logAPI.getLogsByDate(date);
      setLogs(response.data.logs);
      setTotals(response.data.totals);
    } catch (err) {
      console.error('Error fetching logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchGoals = async () => {
    try {
      const response = await goalsAPI.getUserGoals();
      setGoals(response.data);
    } catch (err) {
      console.error('Error fetching goals:', err);
    }
  };

  const calorieGoal = goals.find((g) => g.type === 'calories')?.target || 2000;
  const caloriesRemaining = calorieGoal - totals.totalCalories;

  return (
    <div className="container">
      <div style={{ marginBottom: '20px' }}>
        <label>Date: </label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          style={{ padding: '8px', marginLeft: '10px' }}
        />
      </div>

      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <>
          <div className="dashboard">
            <div className="stat-card">
              <h4>Calories</h4>
              <div className="number">{totals.totalCalories}</div>
              <p style={{ color: '#666', marginTop: '5px' }}>
                Goal: {calorieGoal}
              </p>
              <p
                style={{
                  color: caloriesRemaining >= 0 ? '#27ae60' : '#e74c3c',
                  fontSize: '12px',
                }}
              >
                {caloriesRemaining >= 0 ? '+' : ''}
                {caloriesRemaining} remaining
              </p>
            </div>

            <div className="stat-card">
              <h4>Protein</h4>
              <div className="number">{totals.totalProtein.toFixed(1)}g</div>
            </div>

            <div className="stat-card">
              <h4>Carbs</h4>
              <div className="number">{totals.totalCarbs.toFixed(1)}g</div>
            </div>

            <div className="stat-card">
              <h4>Fats</h4>
              <div className="number">{totals.totalFats.toFixed(1)}g</div>
            </div>
          </div>

          <h3 style={{ marginTop: '30px', marginBottom: '15px' }}>
            Today's Food Log
          </h3>
          {logs.length === 0 ? (
            <p style={{ color: '#666' }}>No food logged yet today</p>
          ) : (
            <div className="list">
              {logs.map((log) => (
                <div key={log._id} className="list-item">
                  <div className="list-item-content">
                    <p style={{ fontWeight: 'bold' }}>
                      {log.foodId.name} × {log.quantity}
                    </p>
                    <p style={{ fontSize: '12px', color: '#666' }}>
                      {(log.foodId.calories * log.quantity).toFixed(0)} cal |
                      Protein: {(log.foodId.proteinGrams * log.quantity).toFixed(1)}g
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Dashboard;