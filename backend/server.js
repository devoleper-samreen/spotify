import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { getAuthUrl, handleCallback } from './utils/spotifyAuth.js';
import spotifyRoutes from './routes/spotify.js';

dotenv.config();

// Debug: Check if env vars are loaded
console.log('Environment variables loaded:');
console.log('CLIENT_ID:', process.env.SPOTIFY_CLIENT_ID ? 'YES' : 'NO');
console.log('CLIENT_SECRET:', process.env.SPOTIFY_CLIENT_SECRET ? 'YES' : 'NO');
console.log('REDIRECT_URI:', process.env.SPOTIFY_REDIRECT_URI);
console.log('PORT:', process.env.PORT);

const app = express();
const PORT = process.env.PORT || 3000;


// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Spotify API Integration',
    endpoints: {
      spotify: {
        main: 'GET /spotify - Get top 10 tracks and now playing',
        topTracks: 'GET /spotify/top-tracks - Get top 10 tracks only',
        nowPlaying: 'GET /spotify/now-playing - Get currently playing track',
        play: 'PUT /spotify/play/:trackId - Play a specific track',
        pause: 'PUT /spotify/pause - Pause current playback',
        devices: 'GET /spotify/devices - Get available devices'
      },
      auth: {
        login: 'GET /auth/login - Start Spotify OAuth flow',
        callback: 'GET /auth/callback - OAuth callback endpoint',
        status: 'GET /auth/status - Check authentication status'
      }
    },
    documentation: 'Visit /auth/login to authenticate with Spotify first'
  });
});

// Authentication routes
app.get('/auth/login', (req, res) => {
  const authUrl = getAuthUrl();
  res.redirect(authUrl);
});

app.get('/auth/callback', async (req, res) => {
  const { code } = req.query;

  if (!code) {
    return res.status(400).json({
      success: false,
      error: 'Authorization code not provided'
    });
  }

  try {
    const tokens = await handleCallback(code);

    res.json({
      success: true,
      message: 'Successfully authenticated with Spotify!',
      tokens: {
        expiresIn: tokens.expiresIn,
        note: 'Access and refresh tokens have been saved to .env file'
      },
      nextSteps: 'You can now use the /spotify endpoints',
      endpoints: {
        main: '/spotify',
        topTracks: '/spotify/top-tracks',
        nowPlaying: '/spotify/now-playing',
        play: '/spotify/play/:trackId',
        pause: '/spotify/pause'
      }
    });
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to authenticate',
      message: error.message
    });
  }
});

app.get('/auth/status', (req, res) => {
  const hasAccessToken = !!process.env.SPOTIFY_ACCESS_TOKEN;
  const hasRefreshToken = !!process.env.SPOTIFY_REFRESH_TOKEN;

  res.json({
    authenticated: hasAccessToken && hasRefreshToken,
    hasAccessToken,
    hasRefreshToken,
    message: hasAccessToken && hasRefreshToken
      ? 'Authenticated with Spotify'
      : 'Not authenticated. Visit /auth/login to authenticate'
  });
});

// Spotify API routes
app.use('/spotify', spotifyRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    availableEndpoints: {
      root: 'GET /',
      spotify: 'GET /spotify',
      login: 'GET /auth/login',
      status: 'GET /auth/status'
    }
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`\nSpotify API Server running on port ${PORT}`);
  console.log(`\nAvailable endpoints:`);
  console.log(`  - http://localhost:${PORT}/ (API documentation)`);
  console.log(`  - http://localhost:${PORT}/auth/login (Authenticate with Spotify)`);
  console.log(`  - http://localhost:${PORT}/auth/status (Check auth status)`);
  console.log(`  - http://localhost:${PORT}/spotify (Main endpoint - top tracks + now playing)`);
  console.log(`\nFirst time setup:`);
  console.log(`  1. Make sure you've set up .env with your Spotify credentials`);
  console.log(`  2. Visit http://localhost:${PORT}/auth/login to authenticate`);
  console.log(`  3. After authentication, access http://localhost:${PORT}/spotify\n`);
});

export default app;
