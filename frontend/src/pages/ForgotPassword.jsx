import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Compass, Loader2, Plane, Map, Globe, Camera, Briefcase, MapPin, ArrowLeft } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const navigate = useNavigate();

  useDocumentTitle('Forgot Password');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    setMessage({ text: '', type: '' });
    setIsLoading(true);

    try {
      const res = await axios.post('http://localhost:5000/api/auth/forgot-password', { email });
      
      setMessage({
        text: res.data.message || 'If that email address is in our database, we will send you an email to reset your password.',
        type: 'success'
      });
      setEmail('');
    } catch (err) {
      setMessage({
        text: err.response?.data?.message || 'An error occurred. Please try again.',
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
        <h1 style={{ marginBottom: '12px', fontSize: '1.8rem' }}>Forgot Password</h1>
        <p style={{ marginBottom: '32px', color: 'var(--text-muted)' }}>
          Enter your email address and we'll send you a link to reset your password.
        </p>
        
        {message.text && (
          <div className={`login-message login-message--${message.type}`}>
            {message.text}
          </div>
        )}
        
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '24px', textAlign: 'left' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', fontWeight: '500' }}>
              Email Address
            </label>
            <input 
              type="email" 
              placeholder="you@example.com" 
              className="input-field"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (message.text) setMessage({ text: '', type: '' });
              }}
              required
              disabled={isLoading}
            />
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
            disabled={isLoading || !email}
          >
            {isLoading ? (
              <>
                <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
                Sending...
              </>
            ) : (
              'Send Reset Link'
            )}
          </button>
        </form>

        <div 
          onClick={() => navigate('/login')}
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            gap: '8px',
            color: 'var(--text-muted)', 
            cursor: 'pointer', 
            fontSize: '0.9rem',
            marginTop: '16px'
          }}
        >
          <ArrowLeft size={16} />
          Back to Login
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
