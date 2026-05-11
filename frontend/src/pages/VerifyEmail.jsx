import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Compass, CheckCircle, AlertCircle, Mail } from 'lucide-react';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading'); // loading, success, error, pending
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [isResending, setIsResending] = useState(false);

  const token = searchParams.get('token');

  useEffect(() => {
    // Auto-verify if token is present
    if (token) {
      verifyEmail(token);
    } else {
      setStatus('pending');
    }
  }, [token]);

  const verifyEmail = async (verificationToken) => {
    try {
      setStatus('loading');
      const response = await axios.post('http://localhost:5000/api/auth/verify-email', {
        token: verificationToken,
      });
      setStatus('success');
      setMessage(response.data.message);
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (error) {
      setStatus('error');
      setMessage(error.response?.data?.message || 'Verification failed. Please try again.');
    }
  };

  const handleResendVerification = async (e) => {
    e.preventDefault();
    if (!email) {
      alert('Please enter your email address');
      return;
    }

    try {
      setIsResending(true);
      const response = await axios.post('http://localhost:5000/api/auth/request-verification', {
        email,
      });
      setStatus('success');
      setMessage(response.data.message);
    } catch (error) {
      setStatus('error');
      setMessage(error.response?.data?.message || 'Failed to resend verification email');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
      <div className="panel" style={{ padding: '40px', width: '100%', maxWidth: '500px', textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
          <Compass size={48} color="var(--primary-color)" />
        </div>
        <h1 style={{ marginBottom: '12px', fontSize: '2rem' }}>TripLog</h1>

        {status === 'loading' && (
          <>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
              Verifying your email...
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: 'var(--primary-color)',
                animation: 'pulse 1.5s infinite',
              }}></div>
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: 'var(--primary-color)',
                animation: 'pulse 1.5s infinite 0.3s',
              }}></div>
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: 'var(--primary-color)',
                animation: 'pulse 1.5s infinite 0.6s',
              }}></div>
            </div>
          </>
        )}

        {status === 'success' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
              <CheckCircle size={64} color="#2ecc71" />
            </div>
            <h2 style={{ color: '#2ecc71', marginBottom: '12px' }}>Verification Successful!</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px', lineHeight: '1.6' }}>
              {message}
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Redirecting to login page...
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
              <AlertCircle size={64} color="#e74c3c" />
            </div>
            <h2 style={{ color: '#e74c3c', marginBottom: '12px' }}>Verification Failed</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px', lineHeight: '1.6' }}>
              {message}
            </p>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px', fontSize: '0.9rem' }}>
              Request a new verification email below
            </p>
          </>
        )}

        {status === 'pending' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
              <Mail size={64} color="var(--primary-color)" />
            </div>
            <h2 style={{ marginBottom: '12px' }}>Verify Your Email</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px', lineHeight: '1.6' }}>
              Didn't receive a verification email? Enter your email address to resend it.
            </p>
          </>
        )}

        {(status === 'error' || status === 'pending') && (
          <form onSubmit={handleResendVerification}>
            <input
              type="email"
              placeholder="Enter your email address"
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{ marginBottom: '16px' }}
            />
            <button
              type="submit"
              className="btn"
              style={{ width: '100%', justifyContent: 'center' }}
              disabled={isResending}
            >
              {isResending ? 'Sending...' : 'Resend Verification Email'}
            </button>
          </form>
        )}

        <div style={{ marginTop: '24px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          {status !== 'success' && (
            <>
              Remember your password? {' '}
              <span
                onClick={() => navigate('/login')}
                style={{ color: 'var(--primary-color)', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Log in
              </span>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
          100% {
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
};

export default VerifyEmail;
