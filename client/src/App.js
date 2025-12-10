import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import FoodLogger from './components/Foodlogger';
import History from './components/History';
import Settings from './components/Settings';

function App() {
  const [currentPage, setCurrentPage] = useState('login');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUsername = localStorage.getItem('username');
    if (token) {
      setIsLoggedIn(true);
      setUsername(storedUsername);
      setCurrentPage('dashboard');
    }
  }, []);

  const handleLogin = () => {
    setIsLoggedIn(true);
    setUsername(localStorage.getItem('username'));
    setCurrentPage('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('username');
    setIsLoggedIn(false);
    setCurrentPage('login');
  };

  if (!isLoggedIn) {
    return (
      <div>
        <nav>
          <h1>🍎 Calorie Tracker</h1>
        </nav>
        {currentPage === 'login' ? (
          <Login onLogin={handleLogin} />
        ) : (
          <Register onRegisterSuccess={() => setCurrentPage('login')} />
        )}
        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <button
            className="secondary"
            onClick={() => setCurrentPage(currentPage === 'login' ? 'register' : 'login')}
          >
            {currentPage === 'login' ? 'Create Account' : 'Back to Login'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <nav>
        <div>
          <h1>🍎 Calorie Tracker</h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <a 
            onClick={() => setCurrentPage('dashboard')}
            style={{ cursor: 'pointer' }}
          >
            Dashboard
          </a>
          <a 
            onClick={() => setCurrentPage('logger')}
            style={{ cursor: 'pointer' }}
          >
            Log Food
          </a>
          <a 
            onClick={() => setCurrentPage('history')}
            style={{ cursor: 'pointer' }}
          >
            History
          </a>
          <a 
            onClick={() => setCurrentPage('settings')}
            style={{ cursor: 'pointer' }}
          >
            Settings
          </a>
          <span style={{ color: '#bbb', fontSize: '14px' }}>|</span>
          <span style={{ color: '#ccc', fontSize: '13px' }}>{username}</span>
          <button
            className="secondary"
            onClick={handleLogout}
            style={{ padding: '5px 10px', fontSize: '12px' }}
          >
            Logout
          </button>
        </div>
      </nav>

      {currentPage === 'dashboard' && <Dashboard />}
      {currentPage === 'logger' && <FoodLogger />}
      {currentPage === 'history' && <History />}
      {currentPage === 'settings' && <Settings />}
    </div>
  );
}

export default App;