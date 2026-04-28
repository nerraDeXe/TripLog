import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Compass } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoginMode, setIsLoginMode] = useState(true);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isLoginMode) {
      const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
      if (!passwordRegex.test(password)) {
        alert('Password must be at least 8 characters long, include an uppercase letter, a lowercase letter, a number, and a special character.');
        return;
      }
    }

    try {
      const endpoint = isLoginMode ? '/api/auth/login' : '/api/auth/register';
      const res = await axios.post(`http://localhost:5000${endpoint}`, { email, password });
      
      if (res.data.token) {
        localStorage.setItem('token', res.data.token);
        navigate('/dashboard');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Authentication failed. Please try again.');
    }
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
          <button type="submit" className="btn" style={{ width: '100%', justifyContent: 'center' }}>
            {isLoginMode ? 'Explore Now' : 'Sign Up'}
          </button>
        </form>
        
        <div style={{ marginTop: '24px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          {isLoginMode ? "Don't have an account? " : "Already have an account? "}
          <span 
            onClick={() => setIsLoginMode(!isLoginMode)}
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
