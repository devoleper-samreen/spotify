# Spotify API Integration

A Node.js/Express API that integrates with Spotify to display your top 10 tracks and control playback.

## Features

- Get your top 10 most listened tracks
- View currently playing song
- Play any track from your top 10
- Pause/stop current playback
- OAuth 2.0 authentication with token refresh
- RESTful JSON API endpoints

## Prerequisites

1. Node.js installed (v14 or higher)
2. A Spotify account (Premium required for playback control)
3. A Spotify Developer application

## Setup Instructions

### 1. Create Spotify Developer Application

1. Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Log in with your Spotify account
3. Click "Create an App"
4. Fill in the app name and description
5. Once created, note down your **Client ID** and **Client Secret**
6. Click "Edit Settings"
7. Add Redirect URI: `http://localhost:3000/auth/callback` (for local development)
8. For production, add your production URL: `https://yourportfolio.com/auth/callback`
9. Save the settings

### 2. Configure Environment Variables

1. Copy the `.env.example` file to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and add your Spotify credentials:
   ```env
   SPOTIFY_CLIENT_ID=your_client_id_from_spotify_dashboard
   SPOTIFY_CLIENT_SECRET=your_client_secret_from_spotify_dashboard
   SPOTIFY_REDIRECT_URI=http://localhost:3000/auth/callback
   PORT=3000
   ```

### 3. Install Dependencies

```bash
npm install
```

### 4. Run the Server

```bash
npm start
```

The server will start on `http://localhost:3000`

### 5. Authenticate with Spotify

1. Open your browser and visit: `http://localhost:3000/auth/login`
2. You'll be redirected to Spotify to authorize the application
3. After authorization, you'll be redirected back with a success message
4. Your access and refresh tokens will be automatically saved to `.env`

### 6. Test the API

Once authenticated, you can access:
- `http://localhost:3000/spotify` - Main endpoint with top tracks and now playing

## API Endpoints

### Main Endpoints

#### `GET /spotify`
Get top 10 tracks and currently playing song in one response.

**Response:**
```json
{
  "success": true,
  "timestamp": "2024-01-15T10:30:00.000Z",
  "nowPlaying": {
    "name": "Song Name",
    "artist": "Artist Name",
    "album": "Album Name",
    "albumArt": "https://...",
    "trackId": "spotify_track_id",
    "isPlaying": true,
    "progress_ms": 45000,
    "duration_ms": 180000,
    "external_url": "https://open.spotify.com/track/...",
    "pauseUrl": "/spotify/pause"
  },
  "topTracks": [
    {
      "rank": 1,
      "name": "Track Name",
      "artist": "Artist Name",
      "album": "Album Name",
      "albumArt": "https://...",
      "trackId": "spotify_track_id",
      "uri": "spotify:track:...",
      "duration_ms": 240000,
      "popularity": 85,
      "external_url": "https://open.spotify.com/track/...",
      "playUrl": "/spotify/play/spotify_track_id"
    }
    // ... 9 more tracks
  ]
}
```

#### `GET /spotify/top-tracks`
Get only your top 10 tracks.

#### `GET /spotify/now-playing`
Get only the currently playing song.

#### `PUT /spotify/play/:trackId`
Start playing a specific track.

**Example:**
```bash
curl -X PUT http://localhost:3000/spotify/play/3n3Ppam7vgaVa1iaRUc9Lp
```

#### `PUT /spotify/pause`
Pause/stop current playback.

**Example:**
```bash
curl -X PUT http://localhost:3000/spotify/pause
```

#### `GET /spotify/devices`
Get list of available Spotify devices.

### Authentication Endpoints

#### `GET /auth/login`
Initiates Spotify OAuth flow. Redirects to Spotify login.

#### `GET /auth/callback`
OAuth callback endpoint (handled automatically).

#### `GET /auth/status`
Check if the application is authenticated.

## Deployment

### For Production Deployment:

1. **Update Environment Variables:**
   - Set `SPOTIFY_REDIRECT_URI` to your production callback URL
   - Example: `https://yourportfolio.com/auth/callback`

2. **Update Spotify Dashboard:**
   - Add your production redirect URI to the Spotify app settings

3. **Deploy to Your Hosting Platform:**
   - Ensure all environment variables are set
   - Run `npm start` or use your platform's start command

4. **Re-authenticate:**
   - Visit `https://yourportfolio.com/auth/login` to authenticate in production

### Integration with Portfolio Website

To integrate this into your portfolio:

1. Deploy this API to the same server/domain as your portfolio
2. Set up a reverse proxy (nginx/Apache) to route `/spotify` to this API
3. Or deploy as a subdomain: `api.yourportfolio.com`

## Notes

- **Spotify Premium Required:** Playback control (play/pause) requires a Spotify Premium account
- **Active Device Needed:** To control playback, you must have Spotify open on at least one device
- **Token Refresh:** Access tokens are automatically refreshed when they expire
- **Rate Limits:** Be mindful of Spotify API rate limits (reasonable usage should be fine)

## Troubleshooting

### "No active device" error
- Open Spotify on your computer, phone, or web player
- Start playing any song manually first
- Then try the API endpoints

### "Authentication failed"
- Visit `/auth/login` again to re-authenticate
- Check that your `.env` file has correct credentials
- Ensure redirect URI matches exactly in Spotify Dashboard and `.env`

### "Token expired" error
- The refresh token should handle this automatically
- If it persists, re-authenticate via `/auth/login`

## Project Structure

```
spotify/
├── server.js                 # Main Express server
├── routes/
│   └── spotify.js           # API route definitions
├── controllers/
│   └── spotifyController.js # Business logic
├── utils/
│   └── spotifyAuth.js       # Authentication helpers
├── .env                     # Environment variables (not in git)
├── .env.example             # Template for environment variables
├── .gitignore              # Git ignore rules
├── package.json            # Dependencies and scripts
└── README.md               # This file
```

## Technologies Used

- Node.js
- Express.js
- spotify-web-api-node
- CORS
- dotenv
- cookie-parser

## License

ISC

## Author

Samreen Malik
