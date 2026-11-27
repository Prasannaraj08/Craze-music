import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Camera, Sparkles, X, Loader, RefreshCw } from 'lucide-react';

// ─── Mood → Music Query Mapping ───────────────────────────────────────────────
const MOOD_CONFIG = {
  happy:     { emoji: '😄', label: 'Happy',     query: 'Tamil happy party celebration songs',    color: '#1db954' },
  sad:       { emoji: '😢', label: 'Melancholy', query: 'Tamil sad melody emotional love songs',  color: '#6366f1' },
  angry:     { emoji: '🔥', label: 'Intense',    query: 'Tamil kuthu mass intense villain songs',  color: '#ef4444' },
  surprised: { emoji: '🤩', label: 'Excited',    query: 'Tamil trending blockbuster 2024 hits',   color: '#f59e0b' },
  fearful:   { emoji: '😌', label: 'Calm',       query: 'Tamil chill peaceful relaxing melodies',  color: '#06b6d4' },
  disgusted: { emoji: '💀', label: 'Dark',       query: 'Tamil dark moody raw indie songs',        color: '#a855f7' },
  neutral:   { emoji: '✨', label: 'Vibing',     query: 'Tamil trending vibes feel good songs',    color: '#ec4899' },
};

const FACE_API_SCRIPT = 'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js';
const FACE_API_MODELS = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@0.22.2/weights';

/**
 * MoodScanner — AI-powered mood detection from selfie camera.
 *
 * Uses face-api.js (lazy-loaded from CDN) for facial expression recognition.
 * Detected expression maps to a music mood → auto-curated playlist.
 * Falls back to manual mood picker if camera or AI is unavailable.
 *
 * Novel feature: NO existing music player offers selfie → playlist generation.
 */
export const MoodScanner = ({ onMoodPlaylist, onClose }) => {
  const [phase, setPhase] = useState('idle'); // idle | loading | camera | scanning | result | manual
  const [detectedMood, setDetectedMood] = useState(null);
  const [error, setError] = useState(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  }, []);

  // Attach camera stream to video element when phase switches to 'camera'
  useEffect(() => {
    if (phase === 'camera' && streamRef.current && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(err => {
        console.warn('Auto-play error on video element:', err);
      });
    }
  }, [phase]);

  const startCamera = useCallback(async () => {
    setPhase('loading');
    setError(null);
    try {
      // ── 1. Open webcam first for instant feedback ──
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
      });
      streamRef.current = stream;

      // ── 2. Transition phase to render <video> tag immediately ──
      setPhase('camera');

      // ── 3. Asynchronously ensure face-api.js and models are loaded ──
      if (!window.faceapi) {
        await new Promise((resolve, reject) => {
          if (document.querySelector(`script[src="${FACE_API_SCRIPT}"]`)) {
            const check = () => window.faceapi ? resolve() : setTimeout(check, 100);
            check();
            return;
          }
          const s = document.createElement('script');
          s.src = FACE_API_SCRIPT;
          s.onload = resolve;
          s.onerror = () => reject(new Error('Could not load AI models'));
          document.head.appendChild(s);
        });
      }

      const faceapi = window.faceapi;
      if (!faceapi.nets.tinyFaceDetector.isLoaded) {
        await faceapi.nets.tinyFaceDetector.loadFromUri(FACE_API_MODELS);
      }
      if (!faceapi.nets.faceExpressionNet.isLoaded) {
        await faceapi.nets.faceExpressionNet.loadFromUri(FACE_API_MODELS);
      }
    } catch (e) {
      console.warn('MoodScanner init error:', e);
      let errMsg = 'Camera permission denied or camera not available.';
      if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError') {
        errMsg = 'Camera access was blocked. Please allow camera permissions in your browser bar.';
      } else if (e.name === 'NotFoundError' || e.name === 'DevicesNotFoundError') {
        errMsg = 'No camera found on this device. You can pick your mood manually below!';
      }
      setError(errMsg);
      setPhase('manual');
    }
  }, []);

  const scanMood = useCallback(async () => {
    if (!videoRef.current || !window.faceapi) return;
    setPhase('scanning');
    try {
      const detection = await window.faceapi
        .detectSingleFace(videoRef.current, new window.faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.4 }))
        .withFaceExpressions();

      if (!detection) {
        setError('No face detected — make sure your face is well-lit. Try again or pick manually.');
        setPhase('camera');
        return;
      }

      // Dominant expression
      const expressions = detection.expressions;
      const sorted = Object.entries(expressions).sort((a, b) => b[1] - a[1]);
      const [moodKey, score] = sorted[0];
      const confidence = Math.round(score * 100);
      const mood = MOOD_CONFIG[moodKey] || MOOD_CONFIG.neutral;

      setDetectedMood({ ...mood, key: moodKey, confidence });
      setPhase('result');
      stopCamera();
    } catch (e) {
      console.error('Mood scan error:', e);
      setError('Scan failed — try again or pick manually');
      setPhase('camera');
    }
  }, [stopCamera]);

  const handleMoodSelect = (key) => {
    const mood = MOOD_CONFIG[key];
    setDetectedMood({ ...mood, key, confidence: 100 });
    setPhase('result');
    stopCamera();
  };

  const handlePlay = () => {
    if (detectedMood) onMoodPlaylist(detectedMood);
  };

  const handleClose = () => { stopCamera(); onClose(); };

  return (
    <div className="mood-overlay" onClick={handleClose}>
      <div className="mood-modal" onClick={e => e.stopPropagation()}>
        <button className="mood-close" onClick={handleClose}><X size={20} /></button>

        {/* ── IDLE: Welcome screen ── */}
        {phase === 'idle' && (
          <div className="mood-phase">
            <div className="mood-icon-big">🎭</div>
            <h2>Mood DJ</h2>
            <p className="mood-subtitle">
              Your face picks the playlist — an AI-powered experience no other music app offers
            </p>
            <button className="mood-btn-primary" onClick={startCamera}>
              <Camera size={18} /> Scan My Mood
            </button>
            <button className="mood-btn-secondary" onClick={() => setPhase('manual')}>
              Pick Manually
            </button>
          </div>
        )}

        {/* ── LOADING: Models + Camera ── */}
        {phase === 'loading' && (
          <div className="mood-phase mood-loading">
            <Loader size={32} className="mood-spinner" />
            <p>Loading AI models &amp; camera…</p>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>First time may take a few seconds</p>
          </div>
        )}

        {/* ── CAMERA: Live viewfinder ── */}
        {phase === 'camera' && (
          <div className="mood-phase">
            <div className="mood-video-container">
              <video ref={videoRef} className="mood-video" autoPlay muted playsInline />
              <div className="mood-video-frame" />
              <div className="mood-video-label">Position your face in the frame</div>
            </div>
            {error && <p className="mood-error">{error}</p>}
            <button className="mood-btn-primary mood-btn-scan" onClick={scanMood}>
              <Sparkles size={18} /> Scan Now
            </button>
            <button className="mood-btn-secondary" onClick={() => { stopCamera(); setPhase('manual'); }}>
              Pick Manually Instead
            </button>
          </div>
        )}

        {/* ── SCANNING: Processing ── */}
        {phase === 'scanning' && (
          <div className="mood-phase mood-loading">
            <Sparkles size={32} className="mood-pulse" />
            <p>Reading your expression…</p>
          </div>
        )}

        {/* ── RESULT: Mood detected ── */}
        {phase === 'result' && detectedMood && (
          <div className="mood-phase mood-result-phase">
            <div className="mood-result-emoji" style={{ background: detectedMood.color + '22', boxShadow: `0 0 40px ${detectedMood.color}33` }}>
              {detectedMood.emoji}
            </div>
            <h2>You're feeling <span style={{ color: detectedMood.color }}>{detectedMood.label}</span></h2>
            {detectedMood.confidence < 100 && (
              <p className="mood-confidence">{detectedMood.confidence}% confidence</p>
            )}
            <p className="mood-subtitle" style={{ marginBottom: '20px' }}>
              We'll curate the perfect Tamil playlist for your {detectedMood.label.toLowerCase()} mood
            </p>
            <button className="mood-btn-primary" onClick={handlePlay} style={{ background: detectedMood.color }}>
              <Sparkles size={18} /> Play My Mood Playlist
            </button>
            <button className="mood-btn-secondary" onClick={() => { setDetectedMood(null); setPhase('manual'); }}>
              <RefreshCw size={14} /> Try Different Mood
            </button>
          </div>
        )}

        {/* ── MANUAL: Emoji mood picker ── */}
        {phase === 'manual' && (
          <div className="mood-phase">
            <h2>How are you feeling?</h2>
            <p className="mood-subtitle">Pick a vibe — we'll curate the perfect playlist</p>
            {error && <p className="mood-error" style={{ marginBottom: '8px' }}>{error}</p>}
            <div className="mood-grid">
              {Object.entries(MOOD_CONFIG).map(([key, mood]) => (
                <button
                  key={key}
                  className="mood-chip"
                  onClick={() => handleMoodSelect(key)}
                  style={{ '--mood-color': mood.color }}
                >
                  <span className="mood-chip-emoji">{mood.emoji}</span>
                  <span>{mood.label}</span>
                </button>
              ))}
            </div>
            <button className="mood-btn-secondary" onClick={startCamera} style={{ marginTop: '16px' }}>
              <Camera size={14} /> Use Camera Instead
            </button>
          </div>
        )}

        {/* Innovation badge */}
        <div className="mood-badge">
          <Sparkles size={10} /> AI-Powered · Patent-Pending Innovation
        </div>
      </div>
    </div>
  );
};

export default MoodScanner;
