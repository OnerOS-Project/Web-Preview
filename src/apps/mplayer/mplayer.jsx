import React, { useState, useEffect, useRef } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMusic, faCompactDisc, faShuffle, faBackwardStep, faPause, faPlay, faForwardStep, faVolumeHigh, faRepeat, faPlus, faTrash } from '@fortawesome/free-solid-svg-icons';
import { usePreferences } from '../../core/system/preferences/desktopPreferences';
import { loadJSON, saveJSON } from '../../utils/storage';
import './mplayer.css';

const STORAGE_KEY = 'mplayer_playlist';

// The demo tracks have no sound; they play in silence for their duration.
const DEMO_PLAYLIST = [
  { id: 1, title: 'Summer Vibes', artist: 'DJ Cool', duration: '3:45', url: '', album: 'Chill Mix' },
  { id: 2, title: 'Night Drive', artist: 'Electronic Dreams', duration: '4:20', url: '', album: 'Midnight' },
  { id: 3, title: 'Coffee Shop Jazz', artist: 'Jazz Ensemble', duration: '5:12', url: '', album: 'Relaxation' },
];

const UNKNOWN_DURATION = 180;

/** Seconds of a "m:ss" duration. */
const parseDuration = (text) => {
  const [mins, secs] = String(text).split(':').map(Number);
  return mins * 60 + secs || UNKNOWN_DURATION;
};

function MPlayer() {
  const [activeTab, setActiveTab] = useState('player');
  const [playlist, setPlaylist] = useState(() => loadJSON(STORAGE_KEY, DEMO_PLAYLIST));
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(70);
  const [repeat, setRepeat] = useState('none'); // none, one, all
  const [shuffle, setShuffle] = useState(false);
  const audioRef = useRef(null);
  const systemVolume = usePreferences().volume;

  const savePlaylist = (tracks) => {
    setPlaylist(tracks);
    saveJSON(STORAGE_KEY, tracks);
  };

  // Tracks with a file use the audio element, the others the timer below.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack?.url) return;
    if (isPlaying) audio.play().catch(() => setIsPlaying(false));
    else audio.pause();
  }, [isPlaying, currentTrack]);

  useEffect(() => {
    if (!isPlaying || !currentTrack || currentTrack.url) return;
    const timer = setInterval(() => setCurrentTime(time => time + 1), 1000);
    return () => clearInterval(timer);
  }, [isPlaying, currentTrack]);

  // The volume of this player is a share of the system volume.
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = (volume / 100) * (systemVolume / 100);
    }
  }, [volume, systemVolume]);

  const handleEnded = () => {
    const isLast = playlist.findIndex(t => t.id === currentTrack?.id) === playlist.length - 1;
    if (repeat === 'one') {
      playTrack(currentTrack);
    } else if (repeat === 'all' || shuffle || !isLast) {
      playNext();
    } else {
      setIsPlaying(false);
      setCurrentTime(0);
    }
  };

  useEffect(() => {
    if (isPlaying && currentTrack && !currentTrack.url && currentTime >= duration) handleEnded();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTime]);

  const formatTime = (seconds) => {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  const playTrack = (track) => {
    setCurrentTrack(track);
    setCurrentTime(0);
    setDuration(parseDuration(track.duration));
    setIsPlaying(true);
    if (audioRef.current) audioRef.current.currentTime = 0;
  };

  const togglePlay = () => {
    if (currentTrack) setIsPlaying(!isPlaying);
    else if (playlist.length > 0) playTrack(playlist[0]);
  };

  const toggleTrack = (track) => {
    if (currentTrack?.id === track.id) setIsPlaying(!isPlaying);
    else playTrack(track);
  };

  const playNext = () => {
    if (!currentTrack || playlist.length === 0) return;

    const others = playlist.filter(t => t.id !== currentTrack.id);
    if (shuffle && others.length > 0) {
      playTrack(others[Math.floor(Math.random() * others.length)]);
      return;
    }
    const currentIndex = playlist.findIndex(t => t.id === currentTrack.id);
    playTrack(playlist[(currentIndex + 1) % playlist.length]);
  };

  const playPrevious = () => {
    if (!currentTrack || playlist.length === 0) return;

    // As on other players: back to the start first, then to the track before.
    if (currentTime > 3) {
      playTrack(currentTrack);
      return;
    }
    const currentIndex = playlist.findIndex(t => t.id === currentTrack.id);
    playTrack(playlist[currentIndex <= 0 ? playlist.length - 1 : currentIndex - 1]);
  };

  // The tracks that really come after the current one.
  const currentIndex = playlist.findIndex(t => t.id === currentTrack?.id);
  const upNext = playlist.length < 2 || currentIndex < 0
    ? playlist.slice(0, 3)
    : Array.from({ length: Math.min(3, playlist.length - 1) }, (_, i) => playlist[(currentIndex + 1 + i) % playlist.length]);

  const handleSeek = (e) => {
    const newTime = parseFloat(e.target.value);
    setCurrentTime(newTime);
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
  };

  const addToPlaylist = () => {
    const title = prompt('Enter song title:');
    if (!title) return;
    
    const artist = prompt('Enter artist name:');
    if (!artist) return;
    
    const newTrack = {
      id: Date.now(),
      title,
      artist,
      duration: '0:00',
      url: '',
      album: 'Unknown'
    };
    
    savePlaylist([...playlist, newTrack]);
  };

  const removeFromPlaylist = (id) => {
    savePlaylist(playlist.filter(t => t.id !== id));
    
    if (currentTrack && currentTrack.id === id) {
      setCurrentTrack(null);
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
    }
  };

  const toggleRepeat = () => {
    const modes = ['none', 'one', 'all'];
    const currentIndex = modes.indexOf(repeat);
    setRepeat(modes[(currentIndex + 1) % modes.length]);
  };

  return (
    <div className="mplayer-container">
      <audio
        ref={audioRef}
        src={currentTrack?.url || undefined}
        data-own-volume
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={handleEnded}
      />
      
      <div className="mplayer-header">
        <h2><FontAwesomeIcon icon={faMusic} /> MPlayer</h2>
        <div className="mplayer-tabs">
          <button 
            className={activeTab === 'player' ? 'tab-active' : ''}
            onClick={() => setActiveTab('player')}
          >
            Now Playing
          </button>
          <button 
            className={activeTab === 'playlist' ? 'tab-active' : ''}
            onClick={() => setActiveTab('playlist')}
          >
            Playlist
          </button>
        </div>
      </div>

      <div className="mplayer-content">
        {activeTab === 'player' && (
          <div className="player-panel">
            <div className="album-art">
              {currentTrack ? (
                <div className="album-cover">
                  <div className="vinyl-disc" style={{ 
                    animation: isPlaying ? 'spin 3s linear infinite' : 'none' 
                  }}>
                    <FontAwesomeIcon icon={faCompactDisc} />
                  </div>
                </div>
              ) : (
                <div className="no-track">
                  <span><FontAwesomeIcon icon={faMusic} /></span>
                  <p>No track selected</p>
                </div>
              )}
            </div>

            {currentTrack && (
              <div className="track-info">
                <h3>{currentTrack.title}</h3>
                <p className="artist">{currentTrack.artist}</p>
                <p className="album">{currentTrack.album}</p>
              </div>
            )}

            <div className="player-controls">
              <div className="progress-bar">
                <span className="time-current">{formatTime(currentTime)}</span>
                <input
                  type="range"
                  min="0"
                  max={duration || 100}
                  value={currentTime}
                  onChange={handleSeek}
                  className="seek-bar"
                />
                <span className="time-duration">{formatTime(duration)}</span>
              </div>

              <div className="control-buttons">
                <button 
                  className="control-btn"
                  onClick={() => setShuffle(!shuffle)}
                  style={{ color: shuffle ? 'var(--color-accent)' : 'var(--text-muted)' }}
                  title="Shuffle"
                >
                  <FontAwesomeIcon icon={faShuffle} />
                </button>
                <button className="control-btn" onClick={playPrevious} title="Previous">
                  <FontAwesomeIcon icon={faBackwardStep} />
                </button>
                <button className="play-btn" onClick={togglePlay} title={isPlaying ? 'Pause' : 'Play'}>
                  {isPlaying ? <FontAwesomeIcon icon={faPause} /> : <FontAwesomeIcon icon={faPlay} />}
                </button>
                <button className="control-btn" onClick={playNext} title="Next">
                  <FontAwesomeIcon icon={faForwardStep} />
                </button>
                <button 
                  className="control-btn"
                  onClick={toggleRepeat}
                  style={{ color: repeat !== 'none' ? 'var(--color-accent)' : 'var(--text-muted)' }}
                  title={`Repeat: ${repeat}`}
                >
                  <FontAwesomeIcon icon={faRepeat} />
                  {repeat === 'one' && <sup>1</sup>}
                </button>
              </div>

              <div className="volume-control">
                <span><FontAwesomeIcon icon={faVolumeHigh} /></span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={volume}
                  onChange={(e) => setVolume(parseInt(e.target.value))}
                  className="volume-bar"
                />
                <span className="volume-value">{volume}%</span>
              </div>
            </div>

            {playlist.length > 0 && (
              <div className="up-next">
                <h4>Up Next</h4>
                <div className="next-tracks">
                  {upNext.map((track) => (
                    <div 
                      key={track.id} 
                      className={`next-track ${currentTrack && currentTrack.id === track.id ? 'active' : ''}`}
                      onClick={() => playTrack(track)}
                    >
                      <span className="track-number"><FontAwesomeIcon icon={faMusic} /></span>
                      <div className="next-track-info">
                        <p className="next-title">{track.title}</p>
                        <p className="next-artist">{track.artist}</p>
                      </div>
                      <span className="next-duration">{track.duration}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'playlist' && (
          <div className="playlist-panel">
            <div className="playlist-header">
              <h3>My Playlist ({playlist.length} tracks)</h3>
              <button className="add-track-btn" onClick={addToPlaylist}>
                <FontAwesomeIcon icon={faPlus} /> Add Track
              </button>
            </div>

            <div className="playlist-list">
              {playlist.length === 0 ? (
                <p className="empty-message">Your playlist is empty. Add some tracks!</p>
              ) : (
                playlist.map((track, index) => (
                  <div 
                    key={track.id} 
                    className={`playlist-item ${currentTrack && currentTrack.id === track.id ? 'playing' : ''}`}
                  >
                    <span className="track-number">{index + 1}</span>
                    <div className="track-details" onClick={() => playTrack(track)}>
                      <h4>{track.title}</h4>
                      <p>{track.artist} • {track.album}</p>
                    </div>
                    <span className="track-duration">{track.duration}</span>
                    <div className="track-actions">
                      <button 
                        className="play-track-btn"
                        onClick={() => toggleTrack(track)}
                      >
                        {currentTrack && currentTrack.id === track.id && isPlaying ? <FontAwesomeIcon icon={faPause} /> : <FontAwesomeIcon icon={faPlay} />}
                      </button>
                      <button 
                        className="remove-track-btn"
                        onClick={() => removeFromPlaylist(track.id)}
                      >
                        <FontAwesomeIcon icon={faTrash} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default MPlayer;
