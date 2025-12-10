import React, { useState, useEffect } from 'react';
import { authAPI, goalsAPI } from '../services/api';

function Settings() {
  const [user, setUser] = useState(null);
  const [goals, setGoals] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  // Edit user form
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');

  // New goal form
  const [goalType, setGoalType] = useState('calories');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalNotes, setGoalNotes] = useState('');

  useEffect(() => {
    fetchUserProfile();
    fetchGoals();
  }, []);

  const fetchUserProfile = async () => {
    try {
      const response = await authAPI.getProfile();
      setUser(response.data);
      setUsername(response.data.username);
      setEmail(response.data.email);
    } catch (err) {
      console.error('Error fetching profile:', err);
      setMessage({ type: 'error', text: 'Failed to load profile' });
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

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      await authAPI.updateProfile({ username, email });
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
      setEditMode(false);
      fetchUserProfile();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.error || 'Failed to update profile',
      });
    }
  };

  const handleCreateGoal = async (e) => {
    e.preventDefault();

    if (!goalTarget) {
      setMessage({ type: 'error', text: 'Please enter a target' });
      return;
    }

    try {
      await goalsAPI.createGoal(
        goalType,
        parseFloat(goalTarget),
        new Date(),
        null,
        goalNotes
      );
      setMessage({ type: 'success', text: 'Goal created successfully!' });
      setGoalType('calories');
      setGoalTarget('');
      setGoalNotes('');
      fetchGoals();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.error || 'Failed to create goal',
      });
    }
  };

  const handleDeleteGoal = async (goalId) => {
    if (window.confirm('Are you sure you want to delete this goal?')) {
      try {
        await goalsAPI.deleteGoal(goalId);
        setMessage({ type: 'success', text: 'Goal deleted!' });
        fetchGoals();
        setTimeout(() => setMessage(''), 3000);
      } catch (err) {
        setMessage({
          type: 'error',
          text: err.response?.data?.error || 'Failed to delete goal',
        });
      }
    }
  };

  if (loading) {
    return <div className="container"><div className="loading">Loading...</div></div>;
  }

  return (
    <div className="container">
      <h2>Settings</h2>

      {message && (
        <div className={message.type === 'error' ? 'error' : 'success'}>
          {message.text}
        </div>
      )}

      {/* Profile Section */}
      <div className="card" style={{ marginBottom: '30px' }}>
        <h3>Profile</h3>

        {!editMode ? (
          <div>
            <p>
              <strong>Username:</strong> {user?.username}
            </p>
            <p>
              <strong>Email:</strong> {user?.email}
            </p>
            {user?.profile && (
              <>
                <p>
                  <strong>Age:</strong> {user.profile.age}
                </p>
                <p>
                  <strong>Height:</strong> {user.profile.heightCm} cm
                </p>
                <p>
                  <strong>Weight:</strong> {user.profile.weightKg} kg
                </p>
              </>
            )}
            <button onClick={() => setEditMode(true)} style={{ marginTop: '15px' }}>
              Edit Profile
            </button>
          </div>
        ) : (
          <form onSubmit={handleUpdateProfile}>
            <div>
              <label>Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div>
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
              <button type="submit">Save Changes</button>
              <button
                type="button"
                className="secondary"
                onClick={() => setEditMode(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Goals Section */}
      <div className="card" style={{ marginBottom: '30px' }}>
        <h3>Nutrition Goals</h3>

        {/* Current Goals */}
        {goals.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <h4 style={{ fontSize: '14px', marginBottom: '10px', color: '#666' }}>
              Active Goals
            </h4>
            <div className="list">
              {goals.map((goal) => (
                <div key={goal._id} className="list-item">
                  <div className="list-item-content">
                    <p style={{ fontWeight: 'bold', textTransform: 'capitalize' }}>
                      {goal.type}
                    </p>
                    <p style={{ fontSize: '13px', color: '#666' }}>
                      Target: {goal.target}{' '}
                      {goal.type === 'calories' ? 'cal' : 'g'}
                    </p>
                    {goal.notes && (
                      <p style={{ fontSize: '12px', color: '#999', marginTop: '5px' }}>
                        {goal.notes}
                      </p>
                    )}
                  </div>
                  <div className="list-item-actions">
                    <button
                      className="delete"
                      onClick={() => handleDeleteGoal(goal._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Create New Goal */}
        <form onSubmit={handleCreateGoal}>
          <h4 style={{ fontSize: '14px', marginBottom: '10px', color: '#666' }}>
            Add New Goal
          </h4>

          <div>
            <label>Goal Type</label>
            <select
              value={goalType}
              onChange={(e) => setGoalType(e.target.value)}
            >
              <option value="calories">Calories</option>
              <option value="protein">Protein (g)</option>
              <option value="carbs">Carbs (g)</option>
              <option value="fats">Fats (g)</option>
            </select>
          </div>

          <div>
            <label>Target Value</label>
            <input
              type="number"
              min="1"
              step="1"
              value={goalTarget}
              onChange={(e) => setGoalTarget(e.target.value)}
              placeholder="e.g., 2000"
              required
            />
          </div>

          <div>
            <label>Notes (optional)</label>
            <input
              type="text"
              value={goalNotes}
              onChange={(e) => setGoalNotes(e.target.value)}
              placeholder="e.g., Weight loss goal"
            />
          </div>

          <button type="submit" style={{ marginTop: '15px' }}>
            Create Goal
          </button>
        </form>
      </div>

      {/* About Section */}
      <div className="card">
        <h3>About</h3>
        <p>Calorie Tracker v1.0</p>
        <p style={{ fontSize: '12px', color: '#999', marginTop: '10px' }}>
          Track your daily food intake and reach your nutrition goals.
        </p>
      </div>
    </div>
  );
}

export default Settings;