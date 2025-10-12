import express from 'express';
import {
  getSpotifyData,
  getTopTracks,
  getNowPlaying,
  playTrack,
  pausePlayback,
  getDevices
} from '../controllers/spotifyController.js';
import { ensureAuthenticated } from '../utils/spotifyAuth.js';

const router = express.Router();

// Main endpoint - Get top tracks and now playing
router.get('/', ensureAuthenticated, getSpotifyData);

// Get top 10 tracks only
router.get('/top-tracks', ensureAuthenticated, getTopTracks);

// Get currently playing track
router.get('/now-playing', ensureAuthenticated, getNowPlaying);

// Play a specific track by ID
router.put('/play/:trackId', ensureAuthenticated, playTrack);

// Pause/stop current playback
router.put('/pause', ensureAuthenticated, pausePlayback);

// Get available devices (helpful for debugging)
router.get('/devices', ensureAuthenticated, getDevices);

export default router;
