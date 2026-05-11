const crypto = require('crypto');

// Generate verification token
const generateVerificationToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// Generate token expiry (24 hours from now)
const generateTokenExpiry = () => {
  const now = new Date();
  return new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours
};

// Check if token is expired
const isTokenExpired = (expiryDate) => {
  return new Date() > expiryDate;
};

module.exports = {
  generateVerificationToken,
  generateTokenExpiry,
  isTokenExpired,
};
