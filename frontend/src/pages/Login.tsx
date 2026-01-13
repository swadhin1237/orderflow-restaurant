import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './Login.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const Login: React.FC = () => {
  const [devMode, setDevMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuth();

  useEffect(() => {
    // Check if dev mode is enabled
    fetch(`${API_URL}/auth/dev/status`)
      .then(res => res.json())
      .then(data => setDevMode(data.dev_mode))
      .catch(() => setDevMode(false));
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const handleGoogleLogin = () => {
    window.location.href = authApi.getGoogleLoginUrl();
  };

  const handleDevLogin = async (role: 'customer' | 'admin') => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/dev/login?role=${role}`, {
        method: 'POST',
      });
      const data = await response.json();
      if (data.token) {
        await login(data.token);
        navigate(role === 'admin' ? '/admin' : '/order');
      }
    } catch (error) {
      console.error('Dev login failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="logo">
            <span className="logo-icon">🍽️</span>
            <h1>OrderFlow</h1>
          </div>
          <p className="tagline">Restaurant Order Management</p>
        </div>
        
        <div className="login-content">
          <h2>Welcome</h2>
          <p>Sign in to place orders or manage your restaurant</p>
          
          <button className="google-btn" onClick={handleGoogleLogin}>
            <svg className="google-icon" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </button>

          {devMode && (
            <div className="dev-login-section">
              <div className="dev-divider">
                <span>Development Mode</span>
              </div>
              <div className="dev-buttons">
                <button 
                  className="dev-btn customer"
                  onClick={() => handleDevLogin('customer')}
                  disabled={loading}
                >
                  👤 Login as Customer
                </button>
                <button 
                  className="dev-btn admin"
                  onClick={() => handleDevLogin('admin')}
                  disabled={loading}
                >
                  🔐 Login as Admin
                </button>
              </div>
            </div>
          )}
        </div>
        
        <div className="login-footer">
          <p>Fast • Reliable • Modern</p>
        </div>
      </div>
      
      <div className="login-decoration">
        <div className="floating-element el-1">🍕</div>
        <div className="floating-element el-2">🍔</div>
        <div className="floating-element el-3">🍜</div>
        <div className="floating-element el-4">🥗</div>
        <div className="floating-element el-5">🍰</div>
      </div>
    </div>
  );
};

export default Login;

