import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { Compass, Loader2, Plane, Map, Globe, Camera, Briefcase, MapPin, Eye, EyeOff } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const ResetPassword = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [token, setToken] = useState('');
  
  const navigate = useNavigate();
  const location = useLocation();

  useDocumentTitle('Reset Password');

  useEffect(() => {
    // Extract token from URL query parameters
    const params = new URLSearchParams(location.search);
    const tokenParam = params.get('token');
    
    if (tokenParam) {
      setToken(tokenParam);
    } else {
      setMessage({
        text: 'Invalid or missing reset token. Please request a new password reset.',
        type: 'error'
      });
    }
  }, [location]);

  const validatePassword = (password) => {
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return passwordRegex.test(password);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    setMessage({ text: '', type: '' });

    if (!token) {
      setMessage({
        text: 'Missing reset token. Please request a new password reset.',
        type: 'error'
      });
      return;
    }

    if (password !== confirmPassword) {
      setMessage({
        text: 'Passwords do not match.',
        type: 'error'
      });
      return;
    }

    if (!validatePassword(password)) {
      setMessage({
        text: 'Password must be at least 8 characters long, include an uppercase letter, a lowercase letter, a number, and a special character.',
        type: 'error'
      });
      return;
    }

    setIsLoading(true);

    try {
      const res = await axios.post('http://localhost:5000/api/auth/reset-password', { 
        token,
        password 
      });
      
      setMessage({
        text: res.data.message || 'Password successfully reset! Redirecting to login...',
        type: 'success'
      });
      
      setTimeout(() => {
        navigate('/login');
      }, 3000);
      
    } catch (err) {
      setMessage({
        text: err.response?.data?.message || 'Failed to reset password. The token may be invalid or expired.',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', backgroundColor: 'var(--bg-color)', overflow: 'hidden' }}>
      {/* Subtle Background Icons */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none', zIndex: 0 }}>
        <Plane size={120} style={{ position: 'absolute', top: '10%', left: '10%', transform: 'rotate(15deg)', color: 'var(--primary-color)', opacity: 0.15 }} />
        <Map size={160} style={{ position: 'absolute', bottom: '15%', left: '5%', transform: 'rotate(-15deg)', color: 'var(--primary-color)', opacity: 0.15 }} />
        <Globe size={180} style={{ position: 'absolute', top: '15%', right: '5%', transform: 'rotate(-5deg)', color: 'var(--primary-color)', opacity: 0.15 }} />
        <Camera size={110} style={{ position: 'absolute', bottom: '20%', right: '15%', transform: 'rotate(25deg)', color: 'var(--primary-color)', opacity: 0.15 }} />
        <Briefcase size={130} style={{ position: 'absolute', top: '50%', left: '20%', transform: 'rotate(-10deg)', color: 'var(--primary-color)', opacity: 0.15 }} />
        <MapPin size={90} style={{ position: 'absolute', top: '40%', right: '25%', transform: 'rotate(10deg)', color: 'var(--primary-color)', opacity: 0.15 }} />
      </div>

      <div className="panel" style={{ position: 'relative', zIndex: 1, padding: '40px', width: '100%', maxWidth: '400px', textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
          <Compass size={48} color="var(--primary-color)" />
        </div>
        <h1 style={{ marginBottom: '12px', fontSize: '1.8rem' }}>Set New Password</h1>
        <p style={{ marginBottom: '32px', color: 'var(--text-muted)' }}>
          Please enter your new password below.
        </p>
        
        {message.text && (
          <div className={`login-message login-message--${message.type}`}>
            {message.text}
          </div>
        )}
        
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px', textAlign: 'left' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: '500' }}>
              New Password
            </label>
            <div style={{ position: 'relative' }}>
              <input 
                type={showPassword ? "text" : "password"} 
                placeholder="Enter new password" 
                className="input-field"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (message.type === 'error') setMessage({ text: '', type: '' });
                }}
                required
                disabled={isLoading || !token}
                style={{ paddingRight: '40px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-muted)'
                }}
                disabled={isLoading || !token}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <div style={{ marginBottom: '24px', textAlign: 'left' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: '500' }}>
              Confirm Password
            </label>
            <div style={{ position: 'relative' }}>
              <input 
                type={showConfirmPassword ? "text" : "password"} 
                placeholder="Confirm new password" 
                className="input-field"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (message.type === 'error') setMessage({ text: '', type: '' });
                }}
                required
                disabled={isLoading || !token}
                style={{ paddingRight: '40px' }}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-muted)'
                }}
                disabled={isLoading || !token}
              >
                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <button 
            type="submit" 
            className="btn" 
            style={{ 
              width: '100%', 
              justifyContent: 'center',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '20px'
            }}
            disabled={isLoading || !token}
          >
            {isLoading ? (
              <>
                <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
                Resetting...
              </>
            ) : (
              'Reset Password'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
