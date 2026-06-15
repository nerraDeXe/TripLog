const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    default: null, // Optional for OAuth users
  },
  googleId: {
    type: String,
    unique: true,
    sparse: true, // Allows multiple users with no googleId
  },
  name: {
    type: String,
  },
  profilePicture: {
    type: String,
  },
  authMethod: {
    type: String,
    enum: ['email', 'google'],
    default: 'email',
  },
  isEmailVerified: {
    type: Boolean,
    default: false,
  },
  verificationToken: {
    type: String,
    default: null,
  },
  verificationTokenExpiry: {
    type: Date,
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  resetPasswordToken: {
    type: String,
    default: null,
  },
  resetPasswordExpires: {
    type: Date,
    default: null,
  },
});

module.exports = mongoose.model('User', UserSchema);
