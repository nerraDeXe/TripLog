import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Compass } from 'lucide-react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [rememberMe, setRememberMe] = useState(false);
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    if (!isLoginMode) {
      const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
      if (!passwordRegex.test(password)) {
        setMessage('Password must be at least 8 characters long, include an uppercase letter, a lowercase letter, a number, and a special character.');
        return;
      }
    }

    try {
      const endpoint = isLoginMode ? '/api/auth/login' : '/api/auth/register';
      const res = await axios.post(`http://localhost:5000${endpoint}`, { email, password });
      
      if (res.data.token) {
        // Login successful
        localStorage.setItem('token', res.data.token);
        navigate('/dashboard');
      } else if (res.data.message && !isLoginMode) {
        // Registration successful - redirect to verify email
        setMessage(res.data.message);
        setTimeout(() => {
          navigate('/verify-email');
        }, 2000);
      }
    } catch (err) {
      setMessage(err.response?.data?.message || 'Authentication failed. Please try again.');
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const response = await axios.post(
        'http://localhost:5000/api/auth/google/callback',
        { token: credentialResponse.credential }
      );
      
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
        navigate('/dashboard');
      }
    } catch (err) {
      setMessage(err.response?.data?.message || 'Google authentication failed. Please try again.');
    }
  };

  const handleGoogleError = () => {
    setMessage('Google login failed. Please try again.');
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
      <div className="panel" style={{ padding: '40px', width: '100%', maxWidth: '400px', textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
          <Compass size={48} color="var(--primary-color)" />
        </div>
        <h1 style={{ marginBottom: '12px', fontSize: '2rem' }}>TripLog</h1>
        <p style={{ marginBottom: '32px', color: 'var(--text-muted)' }}>
          {isLoginMode ? 'Login to start your journey' : 'Create an account to get started'}
        </p>
        
        {message && (
          <div style={{
            marginBottom: '20px',
            padding: '12px',
            backgroundColor: isLoginMode || message.includes('successfully') ? '#d4edda' : '#f8d7da',
            color: isLoginMode || message.includes('successfully') ? '#155724' : '#721c24',
            borderRadius: '4px',
            fontSize: '0.9rem',
            border: `1px solid ${isLoginMode || message.includes('successfully') ? '#c3e6cb' : '#f5c6cb'}`,
          }}>
            {message}
          </div>
        )}
        
        <form onSubmit={handleSubmit}>
          <input 
            type="email" 
            placeholder="Email Address" 
            className="input-field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input 
            type="password" 
            placeholder="Password" 
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {isLoginMode && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <input type="checkbox" id="rememberMe" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              <label htmlFor="rememberMe" style={{ fontSize: '0.9rem' }}>Remember me</label>
            </div>
          )}

          <button type="submit" className="btn" style={{ width: '100%', justifyContent: 'center' }}>
            {isLoginMode ? 'Explore Now' : 'Sign Up'}
          </button>
        </form>

        <div style={{ margin: '24px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <hr style={{ flex: 1 }} />
          <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>or</span>
          <hr style={{ flex: 1 }} />
        </div>

        <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || ''}>
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
            locale="en"
            text={isLoginMode ? 'signin_with' : 'signup_with'}
          />
        </GoogleOAuthProvider>
        
        <div style={{ marginTop: '24px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          {isLoginMode ? "Don't have an account? " : "Already have an account? "}
          <span 
            onClick={() => {
              setIsLoginMode(!isLoginMode);
              setMessage('');
            }}
            style={{ color: 'var(--primary-color)', cursor: 'pointer', fontWeight: 'bold' }}
          >
            {isLoginMode ? 'Sign up here' : 'Login here'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default Login;
