import { spotifyApi, handleApiError } from '../utils/spotifyAuth.js';

/**
 * Get user's top 10 tracks and currently playing song
 * Main endpoint: GET /spotify
 */
const getSpotifyData = async (req, res) => {
  try {
    // Fetch top tracks and now playing in parallel
    const [topTracksData, nowPlayingData] = await Promise.all([
      spotifyApi.getMyTopTracks({ limit: 10, time_range: 'medium_term' })
        .catch(error => handleApiError(error, () =>
          spotifyApi.getMyTopTracks({ limit: 10, time_range: 'medium_term' })
        )),
      spotifyApi.getMyCurrentPlayingTrack()
        .catch(error => handleApiError(error, () =>
          spotifyApi.getMyCurrentPlayingTrack()
        ))
    ]);

    // Format top tracks
    const topTracks = topTracksData.body.items.map((track, index) => ({
      rank: index + 1,
      name: track.name,
      artist: track.artists.map(artist => artist.name).join(', '),
      album: track.album.name,
      albumArt: track.album.images[0]?.url || null,
      trackId: track.id,
      uri: track.uri,
      duration_ms: track.duration_ms,
      popularity: track.popularity,
      preview_url: track.preview_url,
      external_url: track.external_urls.spotify,
      playUrl: `/spotify/play/${track.id}`
    }));

    // Format now playing
    let nowPlaying = null;
    if (nowPlayingData.body && nowPlayingData.body.item) {
      const track = nowPlayingData.body.item;
      nowPlaying = {
        name: track.name,
        artist: track.artists.map(artist => artist.name).join(', '),
        album: track.album.name,
        albumArt: track.album.images[0]?.url || null,
        trackId: track.id,
        uri: track.uri,
        isPlaying: nowPlayingData.body.is_playing,
        progress_ms: nowPlayingData.body.progress_ms,
        duration_ms: track.duration_ms,
        external_url: track.external_urls.spotify,
        pauseUrl: '/spotify/pause',
        device: nowPlayingData.body.device ? {
          name: nowPlayingData.body.device.name,
          type: nowPlayingData.body.device.type,
          volume_percent: nowPlayingData.body.device.volume_percent
        } : null
      };
    }

    // Return combined response
    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      nowPlaying: nowPlaying || {
        message: 'No song currently playing',
        isPlaying: false
      },
      topTracks: topTracks,
      actions: {
        playTrack: 'PUT /spotify/play/:trackId',
        pausePlayback: 'PUT /spotify/pause'
      }
    });

  } catch (error) {
    console.error('Error fetching Spotify data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch Spotify data',
      message: error.message,
      details: error.body?.error || null
    });
  }
};

/**
 * Get user's top 10 tracks only
 * GET /spotify/top-tracks
 */
const getTopTracks = async (req, res) => {
  try {
    const data = await spotifyApi.getMyTopTracks({
      limit: 10,
      time_range: 'medium_term'
    }).catch(error => handleApiError(error, () =>
      spotifyApi.getMyTopTracks({ limit: 10, time_range: 'medium_term' })
    ));

    const topTracks = data.body.items.map((track, index) => ({
      rank: index + 1,
      name: track.name,
      artist: track.artists.map(artist => artist.name).join(', '),
      album: track.album.name,
      albumArt: track.album.images[0]?.url || null,
      trackId: track.id,
      uri: track.uri,
      duration_ms: track.duration_ms,
      popularity: track.popularity,
      preview_url: track.preview_url,
      external_url: track.external_urls.spotify,
      playUrl: `/spotify/play/${track.id}`
    }));

    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      count: topTracks.length,
      topTracks: topTracks
    });

  } catch (error) {
    console.error('Error fetching top tracks:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch top tracks',
      message: error.message,
      details: error.body?.error || null
    });
  }
};

/**
 * Get currently playing track
 * GET /spotify/now-playing
 */
const getNowPlaying = async (req, res) => {
  try {
    const data = await spotifyApi.getMyCurrentPlayingTrack()
      .catch(error => handleApiError(error, () =>
        spotifyApi.getMyCurrentPlayingTrack()
      ));

    if (!data.body || !data.body.item) {
      return res.json({
        success: true,
        timestamp: new Date().toISOString(),
        nowPlaying: null,
        message: 'No song currently playing'
      });
    }

    const track = data.body.item;
    const nowPlaying = {
      name: track.name,
      artist: track.artists.map(artist => artist.name).join(', '),
      album: track.album.name,
      albumArt: track.album.images[0]?.url || null,
      trackId: track.id,
      uri: track.uri,
      isPlaying: data.body.is_playing,
      progress_ms: data.body.progress_ms,
      duration_ms: track.duration_ms,
      external_url: track.external_urls.spotify,
      pauseUrl: '/spotify/pause',
      device: data.body.device ? {
        name: data.body.device.name,
        type: data.body.device.type,
        volume_percent: data.body.device.volume_percent
      } : null
    };

    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      nowPlaying: nowPlaying
    });

  } catch (error) {
    console.error('Error fetching now playing:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch now playing',
      message: error.message,
      details: error.body?.error || null
    });
  }
};

/**
 * Start playing a specific track
 * PUT /spotify/play/:trackId
 */
const playTrack = async (req, res) => {
  try {
    const { trackId } = req.params;

    if (!trackId) {
      return res.status(400).json({
        success: false,
        error: 'Track ID is required'
      });
    }

    // Play the track
    await spotifyApi.play({
      uris: [`spotify:track:${trackId}`]
    }).catch(error => handleApiError(error, () =>
      spotifyApi.play({ uris: [`spotify:track:${trackId}`] })
    ));

    // Get the track info to return
    const trackInfo = await spotifyApi.getTrack(trackId)
      .catch(error => handleApiError(error, () =>
        spotifyApi.getTrack(trackId)
      ));

    const track = trackInfo.body;

    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      message: 'Playback started',
      track: {
        name: track.name,
        artist: track.artists.map(artist => artist.name).join(', '),
        album: track.album.name,
        albumArt: track.album.images[0]?.url || null,
        trackId: track.id,
        uri: track.uri,
        external_url: track.external_urls.spotify
      },
      actions: {
        pause: 'PUT /spotify/pause',
        checkNowPlaying: 'GET /spotify/now-playing'
      }
    });

  } catch (error) {
    console.error('Error playing track:', error);

    // Check if error is due to no active device
    if (error.statusCode === 404) {
      return res.status(404).json({
        success: false,
        error: 'No active device',
        message: 'Please open Spotify on one of your devices and try again',
        details: error.body?.error || null
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to play track',
      message: error.message,
      details: error.body?.error || null
    });
  }
};

/**
 * Pause/stop current playback
 * PUT /spotify/pause
 */
const pausePlayback = async (req, res) => {
  try {
    await spotifyApi.pause()
      .catch(error => handleApiError(error, () =>
        spotifyApi.pause()
      ));

    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      message: 'Playback paused',
      actions: {
        checkNowPlaying: 'GET /spotify/now-playing',
        playTrack: 'PUT /spotify/play/:trackId'
      }
    });

  } catch (error) {
    console.error('Error pausing playback:', error);

    // Check if error is due to no active device or nothing playing
    if (error.statusCode === 404) {
      return res.status(404).json({
        success: false,
        error: 'No active device or nothing playing',
        message: 'There is no active playback to pause',
        details: error.body?.error || null
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to pause playback',
      message: error.message,
      details: error.body?.error || null
    });
  }
};

/**
 * Get user's available devices
 * GET /spotify/devices
 */
const getDevices = async (req, res) => {
  try {
    const data = await spotifyApi.getMyDevices()
      .catch(error => handleApiError(error, () =>
        spotifyApi.getMyDevices()
      ));

    const devices = data.body.devices.map(device => ({
      id: device.id,
      name: device.name,
      type: device.type,
      is_active: device.is_active,
      is_private_session: device.is_private_session,
      is_restricted: device.is_restricted,
      volume_percent: device.volume_percent
    }));

    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      devices: devices,
      message: devices.length === 0 ? 'No active devices found. Please open Spotify on one of your devices.' : undefined
    });

  } catch (error) {
    console.error('Error fetching devices:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch devices',
      message: error.message,
      details: error.body?.error || null
    });
  }
};

export {
  getSpotifyData,
  getTopTracks,
  getNowPlaying,
  playTrack,
  pausePlayback,
  getDevices
};
