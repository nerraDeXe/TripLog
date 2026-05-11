# Google OAuth Setup Guide

## Overview
TripLog now supports Google OAuth authentication alongside the existing email/password authentication. Users can sign up and log in using their Google account or email/password.

## Backend Setup

### 1. Install Dependencies (Already Done)
```bash
npm install passport passport-google-oauth20 passport-jwt express-session google-auth-library
```

### 2. Environment Variables
Add the following to `.env` in the backend folder:

```env
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback
```

### 3. Get Google OAuth Credentials
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Enable the Google+ API
4. Go to "Credentials" and create an OAuth 2.0 Client ID (Web application)
5. Add authorized redirect URIs:
   - `http://localhost:5000/api/auth/google/callback` (development)
   - Your production domain callback URL
6. Copy your Client ID and Client Secret

## Frontend Setup

### 1. Install Dependencies (Already Done)
```bash
npm install @react-oauth/google
```

### 2. Environment Variables
Add the following to `.env` in the frontend folder:

```env
VITE_GOOGLE_CLIENT_ID=your_google_client_id_here
```

## API Endpoints

### Email/Password Routes (Existing)
- **POST** `/api/auth/register` - Register with email/password
- **POST** `/api/auth/login` - Login with email/password

### Google OAuth Routes (New)
- **GET** `/api/auth/google` - Redirect to Google for authentication (server-side flow)
- **GET** `/api/auth/google/callback` - Google callback handler (server-side flow)
- **POST** `/api/auth/google/callback` - Frontend token verification (client-side flow)

## Features

✅ Email/password authentication (existing)
✅ Google OAuth authentication (new)
✅ Account linking (if user has email account and logs in with Google using the same email, accounts merge)
✅ JWT token-based authentication
✅ Password hashing with bcrypt
✅ User profile picture storage from Google
✅ User name storage from Google

## User Model Updates

The User model now includes:
- `googleId` - Google user ID (unique, sparse)
- `name` - User's full name (from Google or manual)
- `profilePicture` - User's profile picture URL
- `authMethod` - Authentication method ('email' or 'google')
- `password` - Optional (not required for OAuth users)

## Database Migration

Existing users with email/password auth will continue to work as-is. No migration needed.

## Testing

### Test Email/Password (Existing)
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test@1234"}'
```

### Test Google OAuth (New)
1. Click "Sign in with Google" on the login page
2. Follow Google's OAuth flow
3. You'll be redirected to the dashboard with a JWT token stored

## Account Linking

If a user:
1. Creates an account with email "user@gmail.com" and password
2. Later tries to sign in with Google using the same email "user@gmail.com"
3. The system will automatically link the Google ID to the existing account

## Troubleshooting

### "Invalid client" error
- Verify GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are correct in backend .env
- Verify VITE_GOOGLE_CLIENT_ID is correct in frontend .env

### Redirect URI mismatch error
- Make sure the redirect URI in Google Cloud Console matches exactly
- For development: `http://localhost:5000/api/auth/google/callback`

### Token verification fails
- Ensure the Google token hasn't expired (they expire quickly)
- Verify the CLIENT_ID used in frontend matches the one in backend .env

### CORS issues
- The backend already has CORS enabled
- Make sure frontend is pointing to the correct backend URL

## Security Notes

- Never commit `.env` files with real credentials
- Google Client Secret should never be exposed in frontend
- JWT tokens are short-lived (1 hour expiry) for security
- Passwords are hashed with bcrypt (10 rounds)
- Google provides additional verification through their OAuth flow
