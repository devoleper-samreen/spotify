import SpotifyWebApi from 'spotify-web-api-node';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Debug: Log environment variables
console.log('SpotifyAuth - Environment Check:');
console.log('CLIENT_ID:', process.env.SPOTIFY_CLIENT_ID);
console.log('REDIRECT_URI:', process.env.SPOTIFY_REDIRECT_URI);

// Initialize Spotify API client
const spotifyApi = new SpotifyWebApi({
  clientId: process.env.SPOTIFY_CLIENT_ID,
  clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
  redirectUri: process.env.SPOTIFY_REDIRECT_URI,
});

// Set tokens if they exist in environment variables
if (process.env.SPOTIFY_ACCESS_TOKEN) {
  spotifyApi.setAccessToken(process.env.SPOTIFY_ACCESS_TOKEN);
}
if (process.env.SPOTIFY_REFRESH_TOKEN) {
  spotifyApi.setRefreshToken(process.env.SPOTIFY_REFRESH_TOKEN);
}

/**
 * Generate authorization URL for Spotify OAuth
 */
const getAuthUrl = () => {
  const scopes = [
    'user-read-private',
    'user-read-email',
    'user-top-read',
    'user-read-currently-playing',
    'user-read-playback-state',
    'user-modify-playback-state',
  ];

  return spotifyApi.createAuthorizeURL(scopes, 'state');
};

/**
 * Handle OAuth callback and exchange code for tokens
 */
const handleCallback = async (code) => {
  try {
    const data = await spotifyApi.authorizationCodeGrant(code);

    // Set tokens
    spotifyApi.setAccessToken(data.body.access_token);
    spotifyApi.setRefreshToken(data.body.refresh_token);

    // Save tokens to .env file for persistence
    saveTokensToEnv(data.body.access_token, data.body.refresh_token);

    return {
      accessToken: data.body.access_token,
      refreshToken: data.body.refresh_token,
      expiresIn: data.body.expires_in,
    };
  } catch (error) {
    console.error('Error getting tokens:', error);
    throw error;
  }
};

/**
 * Refresh the access token using refresh token
 */
const refreshAccessToken = async () => {
  try {
    const data = await spotifyApi.refreshAccessToken();
    const accessToken = data.body.access_token;

    spotifyApi.setAccessToken(accessToken);

    // Update the access token in .env file
    saveTokensToEnv(accessToken, process.env.SPOTIFY_REFRESH_TOKEN);

    console.log('Access token refreshed successfully');
    return accessToken;
  } catch (error) {
    console.error('Error refreshing access token:', error);
    throw error;
  }
};

/**
 * Save tokens to .env file for persistence across restarts
 */
const saveTokensToEnv = (accessToken, refreshToken) => {
  try {
    const envPath = path.join(__dirname, '..', '.env');
    let envContent = '';

    // Read existing .env file if it exists
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf8');
    }

    // Update or add tokens
    const lines = envContent.split('\n');
    let accessTokenUpdated = false;
    let refreshTokenUpdated = false;

    for (let i = 0; i < lines.length; i++) {
      if (lines[i].startsWith('SPOTIFY_ACCESS_TOKEN=')) {
        lines[i] = `SPOTIFY_ACCESS_TOKEN=${accessToken}`;
        accessTokenUpdated = true;
      }
      if (lines[i].startsWith('SPOTIFY_REFRESH_TOKEN=')) {
        lines[i] = `SPOTIFY_REFRESH_TOKEN=${refreshToken}`;
        refreshTokenUpdated = true;
      }
    }

    // Add tokens if they weren't in the file
    if (!accessTokenUpdated) {
      lines.push(`SPOTIFY_ACCESS_TOKEN=${accessToken}`);
    }
    if (!refreshTokenUpdated && refreshToken) {
      lines.push(`SPOTIFY_REFRESH_TOKEN=${refreshToken}`);
    }

    // Write back to file
    fs.writeFileSync(envPath, lines.join('\n'));

    // Update process.env as well
    process.env.SPOTIFY_ACCESS_TOKEN = accessToken;
    if (refreshToken) {
      process.env.SPOTIFY_REFRESH_TOKEN = refreshToken;
    }
  } catch (error) {
    console.error('Error saving tokens to .env:', error);
  }
};

/**
 * Middleware to ensure valid access token
 */
const ensureAuthenticated = async (req, res, next) => {
  try {
    // Check if we have an access token
    if (!spotifyApi.getAccessToken()) {
      return res.status(401).json({
        error: 'Not authenticated',
        message: 'Please visit /auth/login to authenticate with Spotify',
        loginUrl: '/auth/login'
      });
    }

    next();
  } catch (error) {
    console.error('Authentication error:', error);

    // Try to refresh token if we have a refresh token
    if (spotifyApi.getRefreshToken()) {
      try {
        await refreshAccessToken();
        next();
      } catch (refreshError) {
        return res.status(401).json({
          error: 'Authentication failed',
          message: 'Please visit /auth/login to re-authenticate with Spotify',
          loginUrl: '/auth/login'
        });
      }
    } else {
      return res.status(401).json({
        error: 'Not authenticated',
        message: 'Please visit /auth/login to authenticate with Spotify',
        loginUrl: '/auth/login'
      });
    }
  }
};

/**
 * Handle Spotify API errors and refresh token if needed
 */
const handleApiError = async (error, retryFunction) => {
  if (error.statusCode === 401) {
    // Token expired, try to refresh
    try {
      await refreshAccessToken();
      // Retry the original request
      return await retryFunction();
    } catch (refreshError) {
      throw new Error('Authentication failed. Please re-authenticate.');
    }
  }
  throw error;
};

export {
  spotifyApi,
  getAuthUrl,
  handleCallback,
  refreshAccessToken,
  ensureAuthenticated,
  handleApiError,
};
