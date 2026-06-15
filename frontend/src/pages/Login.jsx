  import { useState } from 'react';
  import { useNavigate } from 'react-router-dom';
  import axios from 'axios';
  import { Compass, Eye, EyeOff, Loader2, Plane, Map, Globe, Camera, Briefcase, MapPin } from 'lucide-react';
  import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
  import { useDocumentTitle } from '../hooks/useDocumentTitle';

  const Login = () => {
    const [formData, setFormData] = useState({
      email: '',
      password: ''
    });
    const [isLoginMode, setIsLoginMode] = useState(true);
    const [rememberMe, setRememberMe] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState({ text: '', type: '' });
    const navigate = useNavigate();

    useDocumentTitle(isLoginMode ? 'Login' : 'Sign Up');

    const handleInputChange = (e) => {
      const { name, value } = e.target;
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
      // Clear message when user starts typing
      if (message.text) setMessage({ text: '', type: '' });
    };

    const validatePassword = (password) => {
      const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
      return passwordRegex.test(password);
    };

    const handleSubmit = async (e) => {
      e.preventDefault();
      
      // Clear previous message
      setMessage({ text: '', type: '' });

      // Validate password for registration
      if (!isLoginMode && !validatePassword(formData.password)) {
        setMessage({
          text: 'Password must be at least 8 characters long, include an uppercase letter, a lowercase letter, a number, and a special character.',
          type: 'error'
        });
        return;
      }

      setIsLoading(true);

      try {
        const endpoint = isLoginMode ? '/api/auth/login' : '/api/auth/register';
        const res = await axios.post(`http://localhost:5000${endpoint}`, { 
          email: formData.email, 
          password: formData.password 
        });
        
        if (res.data.token) {
          // Login successful
          if (rememberMe) {
            localStorage.setItem('token', res.data.token);
          } else {
            sessionStorage.setItem('token', res.data.token);
          }
          
          setMessage({
            text: isLoginMode ? 'Login successful! Redirecting...' : 'Account created successfully! Redirecting...',
            type: 'success'
          });
          
          setTimeout(() => {
            navigate('/dashboard');
          }, 1500);
        } else if (res.data.message && !isLoginMode) {
          // Registration successful - redirect to verify email
          setMessage({
            text: res.data.message,
            type: 'success'
          });
          setTimeout(() => {
            navigate('/verify-email');
          }, 2000);
        }
      } catch (err) {
        setMessage({
          text: err.response?.data?.message || 'Authentication failed. Please try again.',
          type: 'error'
        });
      } finally {
        setIsLoading(false);
      }
    };

    const handleGoogleSuccess = async (credentialResponse) => {
      setIsLoading(true);
      try {
        const response = await axios.post(
          'http://localhost:5000/api/auth/google/callback',
          { token: credentialResponse.credential }
        );
        
        if (response.data.token) {
          localStorage.setItem('token', response.data.token);
          setMessage({
            text: 'Google login successful! Redirecting...',
            type: 'success'
          });
          setTimeout(() => {
            navigate('/dashboard');
          }, 1500);
        }
      } catch (err) {
        setMessage({
          text: err.response?.data?.message || 'Google authentication failed. Please try again.',
          type: 'error'
        });
      } finally {
        setIsLoading(false);
      }
    };

    const handleGoogleError = () => {
      setMessage({
        text: 'Google login failed. Please try again.',
        type: 'error'
      });
    };

    const toggleMode = () => {
      setIsLoginMode(!isLoginMode);
      setMessage({ text: '', type: '' });
      setFormData({ email: '', password: '' });
      setShowPassword(false);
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
          <h1 style={{ marginBottom: '12px', fontSize: '2rem' }}>TripLog</h1>
          <p style={{ marginBottom: '32px', color: 'var(--text-muted)' }}>
            {isLoginMode ? 'Login to start your journey' : 'Create an account to get started'}
          </p>
          
          {message.text && (
            <div className={`login-message login-message--${message.type}`}>
              {message.text}
            </div>
          )}
          
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '16px', textAlign: 'left' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: '500' }}>
                Email Address
              </label>
              <input 
                name="email"
                type="email" 
                placeholder="you@example.com" 
                className="input-field"
                value={formData.email}
                onChange={handleInputChange}
                required
                disabled={isLoading}
              />
            </div>

            <div style={{ marginBottom: '16px', textAlign: 'left' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: '500' }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input 
                  name="password"
                  type={showPassword ? "text" : "password"} 
                  placeholder="Enter your password" 
                  className="input-field"
                  value={formData.password}
                  onChange={handleInputChange}
                  required
                  disabled={isLoading}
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
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {isLoginMode && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input 
                    type="checkbox" 
                    id="rememberMe" 
                    checked={rememberMe} 
                    onChange={(e) => setRememberMe(e.target.checked)}
                    disabled={isLoading}
                  />
                  <label htmlFor="rememberMe" style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Remember me</label>
                </div>
                <span 
                  onClick={() => navigate('/forgot-password')}
                  style={{ fontSize: '0.9rem', color: 'var(--primary-color)', cursor: 'pointer' }}
                >
                  Forgot Password?
                </span>
              </div>
            )}

            <button 
              type="submit" 
              className="btn" 
              style={{ 
                width: '100%', 
                justifyContent: 'center',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
                  {isLoginMode ? 'Logging in...' : 'Signing up...'}
                </>
              ) : (
                isLoginMode ? 'Explore Now' : 'Sign Up'
              )}
            </button>
          </form>

          <div style={{ margin: '24px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <hr style={{ flex: 1 }} />
            <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>or</span>
            <hr style={{ flex: 1 }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || ''}>
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                locale="en"
                text={isLoginMode ? 'signin_with' : 'signup_with'}
                disabled={isLoading}
              />
            </GoogleOAuthProvider>
          </div>
          
          <div style={{ marginTop: '24px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            {isLoginMode ? "Don't have an account? " : "Already have an account? "}
            <span 
              onClick={toggleMode}
              style={{ color: 'var(--primary-color)', cursor: 'pointer', fontWeight: 'bold' }}
            >
              {isLoginMode ? 'Sign up here' : 'Login here'}
            </span>
          </div>
        </div>
      </div>
    );
  };

  // Add spinner animation to your global CSS or here
  const styleSheet = document.createElement("style");
  styleSheet.textContent = `
    @keyframes spin {
      from {
        transform: rotate(0deg);
      }
      to {
        transform: rotate(360deg);
      }
    }
    
    button:active {
      transform: scale(0.98);
    }

    button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    
    button:disabled:active {
      transform: none;
    }
  `;
  document.head.appendChild(styleSheet);

  export default Login;