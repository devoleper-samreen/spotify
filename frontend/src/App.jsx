import { useState, useEffect } from 'react';
import './App.css';

const API_URL = 'http://localhost:3001'; // Backend API URL

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [spotifyData, setSpotifyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check authentication status on component mount
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const response = await fetch(`${API_URL}/auth/status`);
      const data = await response.json();
      setIsAuthenticated(data.authenticated);

      if (data.authenticated) {
        loadSpotifyData();
      }
      setLoading(false);
    } catch (err) {
      setError('Failed to connect to server. Make sure backend is running on port 3000');
      setLoading(false);
      console.error('Auth check error:', err);
    }
  };

  const loadSpotifyData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/spotify`);
      const data = await response.json();

      if (data.success) {
        setSpotifyData(data);
        setError(null);
      } else {
        setError(data.message || 'Failed to load Spotify data');
      }
      setLoading(false);
    } catch (err) {
      setError('Failed to load Spotify data');
      setLoading(false);
      console.error('Load data error:', err);
    }
  };

  const handleLogin = () => {
    window.location.href = `${API_URL}/auth/login`;
  };

  const handlePlayTrack = async (trackId) => {
    try {
      const response = await fetch(`${API_URL}/spotify/play/${trackId}`, {
        method: 'PUT',
      });
      const data = await response.json();

      if (data.success) {
        alert('🎵 Track is playing!');
        setTimeout(() => loadSpotifyData(), 1000);
      } else {
        alert(data.message || 'Failed to play track. Make sure Spotify is open on a device.');
      }
    } catch (err) {
      alert('Error playing track');
      console.error('Play error:', err);
    }
  };

  const handlePause = async () => {
    try {
      const response = await fetch(`${API_URL}/spotify/pause`, {
        method: 'PUT',
      });
      const data = await response.json();

      if (data.success) {
        alert('⏸ Playback paused!');
        setTimeout(() => loadSpotifyData(), 1000);
      } else {
        alert(data.message || 'Failed to pause');
      }
    } catch (err) {
      alert('Error pausing playback');
      console.error('Pause error:', err);
    }
  };

  if (loading) {
    return (
      <div className="App">
        <div className="container">
          <div className="loading">
            <div className="spinner"></div>
            <h2>Loading...</h2>
          </div>
        </div>
      </div>
    );
  }

  if (error && !isAuthenticated) {
    return (
      <div className="App">
        <div className="container">
          <div className="error-box">
            <h1>⚠️ Error</h1>
            <p>{error}</p>
            <button onClick={() => window.location.reload()} className="retry-btn">
              🔄 Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <div className="container">
        <header className="header">
          <h1>🎵 Spotify Integration</h1>
          <p>My Top Tracks & Now Playing</p>
        </header>

        {!isAuthenticated ? (
          <div className="auth-section">
            <div className="auth-content">
              <h2>Connect your Spotify account</h2>
              <p>View your top tracks and control playback</p>
              <button className="connect-btn" onClick={handleLogin}>
                <span className="spotify-icon">🎵</span>
                Connect with Spotify
              </button>
              <div className="auth-note">
                <small>You'll be redirected to Spotify to authorize this app</small>
              </div>
            </div>
          </div>
        ) : (
          <div className="spotify-content">
            {spotifyData && (
              <>
                {/* Now Playing Section */}
                <section className="now-playing">
                  <h2>🎧 Now Playing</h2>
                  {spotifyData.nowPlaying && spotifyData.nowPlaying.isPlaying ? (
                    <div className="now-playing-card">
                      <div className="track-info">
                        <h3>{spotifyData.nowPlaying.name}</h3>
                        <p className="artist">{spotifyData.nowPlaying.artist}</p>
                        <p className="album">{spotifyData.nowPlaying.album}</p>
                      </div>
                      <button className="pause-btn" onClick={handlePause}>
                        ⏸ Pause
                      </button>
                    </div>
                  ) : (
                    <div className="no-playing">
                      <p>Nothing playing right now</p>
                      <small>Open Spotify on any device and start playing music</small>
                    </div>
                  )}
                </section>

                {/* Top Tracks Section */}
                <section className="top-tracks">
                  <h2>🔥 Top 10 Tracks</h2>
                  <div className="tracks-list">
                    {spotifyData.topTracks.map((track) => (
                      <div key={track.trackId} className="track-item">
                        <div className="track-rank">#{track.rank}</div>
                        <div className="track-details">
                          <h4>{track.name}</h4>
                          <p className="artist">{track.artist}</p>
                          <p className="album">{track.album}</p>
                        </div>
                        <button
                          className="play-btn"
                          onClick={() => handlePlayTrack(track.trackId)}
                          title="Play this track"
                        >
                          ▶
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                <button className="refresh-btn" onClick={loadSpotifyData}>
                  🔄 Refresh Data
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
