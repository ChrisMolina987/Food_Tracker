import React, { useState, useEffect } from 'react';
import { logAPI } from '../services/api';

function History() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('week'); // week, month, all
  const [summary, setSummary] = useState({});

  useEffect(() => {
    fetchHistory();
  }, [filter]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const response = await logAPI.getUserLogs();
      const allLogs = response.data;

      // Filter logs by date
      const filteredLogs = filterLogsByDate(allLogs, filter);
      setLogs(filteredLogs);

      // Calculate summary
      calculateSummary(filteredLogs);
    } catch (err) {
      console.error('Error fetching history:', err);
    } finally {
      setLoading(false);
    }
  };

  const filterLogsByDate = (logs, filterType) => {
    const now = new Date();
    let startDate;

    switch (filterType) {
      case 'week':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'month':
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        break;
      case 'all':
        startDate = new Date(0);
        break;
      default:
        startDate = new Date(now.setDate(now.getDate() - 7));
    }

    return logs
      .filter((log) => new Date(log.date) >= startDate)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  };

  const calculateSummary = (logs) => {
    const summary = logs.reduce(
      (acc, log) => {
        const food = log.foodId;
        return {
          totalCalories: acc.totalCalories + food.calories * log.quantity,
          totalProtein: acc.totalProtein + food.proteinGrams * log.quantity,
          totalCarbs: acc.totalCarbs + food.carbsGrams * log.quantity,
          totalFats: acc.totalFats + food.fatGrams * log.quantity,
          totalEntries: acc.totalEntries + 1,
        };
      },
      {
        totalCalories: 0,
        totalProtein: 0,
        totalCarbs: 0,
        totalFats: 0,
        totalEntries: 0,
      }
    );

    setSummary(summary);
  };

  const formatDate = (dateString) => {
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const groupByDate = (logs) => {
    const grouped = {};
    logs.forEach((log) => {
      const date = formatDate(log.date);
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(log);
    });
    return grouped;
  };

  const calculateDailyTotals = (dayLogs) => {
    return dayLogs.reduce(
      (acc, log) => ({
        calories: acc.calories + log.foodId.calories * log.quantity,
        protein: acc.protein + log.foodId.proteinGrams * log.quantity,
      }),
      { calories: 0, protein: 0 }
    );
  };

  if (loading) {
    return <div className="container"><div className="loading">Loading...</div></div>;
  }

  const groupedLogs = groupByDate(logs);

  return (
    <div className="container">
      <h2>History</h2>

      {/* Filter Buttons */}
      <div style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
        <button
          onClick={() => setFilter('week')}
          className={filter === 'week' ? '' : 'secondary'}
        >
          Last 7 Days
        </button>
        <button
          onClick={() => setFilter('month')}
          className={filter === 'month' ? '' : 'secondary'}
        >
          Last 30 Days
        </button>
        <button
          onClick={() => setFilter('all')}
          className={filter === 'all' ? '' : 'secondary'}
        >
          All Time
        </button>
      </div>

      {/* Summary Cards */}
      {summary.totalEntries > 0 && (
        <div className="dashboard">
          <div className="stat-card">
            <h4>Total Entries</h4>
            <div className="number">{summary.totalEntries}</div>
          </div>

          <div className="stat-card">
            <h4>Avg Daily Calories</h4>
            <div className="number">
              {Math.round(summary.totalCalories / (summary.totalEntries / 5))}
            </div>
          </div>

          <div className="stat-card">
            <h4>Total Protein</h4>
            <div className="number">{summary.totalProtein.toFixed(0)}g</div>
          </div>

          <div className="stat-card">
            <h4>Total Carbs</h4>
            <div className="number">{summary.totalCarbs.toFixed(0)}g</div>
          </div>
        </div>
      )}

      {/* History List */}
      {Object.keys(groupedLogs).length === 0 ? (
        <p style={{ color: '#666', textAlign: 'center', marginTop: '30px' }}>
          No food logs found
        </p>
      ) : (
        <div>
          {Object.entries(groupedLogs).map(([date, dayLogs]) => {
            const dailyTotals = calculateDailyTotals(dayLogs);
            return (
              <div key={date} style={{ marginBottom: '30px' }}>
                <h3 style={{ fontSize: '16px', marginBottom: '10px', color: '#2c3e50' }}>
                  {date} - {dailyTotals.calories.toFixed(0)} cal
                </h3>

                <div className="list">
                  {dayLogs.map((log) => (
                    <div key={log._id} className="list-item">
                      <div className="list-item-content">
                        <p style={{ fontWeight: 'bold', marginBottom: '5px' }}>
                          {log.foodId.name}
                        </p>
                        <p style={{ fontSize: '13px', color: '#666' }}>
                          {log.quantity} × {log.foodId.servingSize} = 
                          {' '}{(log.foodId.calories * log.quantity).toFixed(0)} cal | 
                          Protein: {(log.foodId.proteinGrams * log.quantity).toFixed(1)}g
                        </p>
                        {log.notes && (
                          <p style={{ fontSize: '12px', color: '#999', marginTop: '5px' }}>
                            Note: {log.notes}
                          </p>
                        )}
                        <p style={{ fontSize: '11px', color: '#bbb', marginTop: '5px' }}>
                          {new Date(log.date).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default History;