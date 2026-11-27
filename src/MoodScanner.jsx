import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Camera, Sparkles, X, Loader, RefreshCw, Key, ShieldCheck } from 'lucide-react';

// ─── Mood → Music Topologies ──────────────────────────────────────────────────
const MOOD_CONFIG = {
  happy:     { emoji: '😄', label: 'Happy',     query: 'Tamil happy party celebration songs',    color: '#1db954' },
  sad:       { emoji: '😢', label: 'Melancholy', query: 'Tamil sad melody emotional love songs',  color: '#6366f1' },
  angry:     { emoji: '🔥', label: 'Intense',    query: 'Tamil kuthu mass intense villain songs',  color: '#ef4444' },
  surprised: { emoji: '🤩', label: 'Excited',    query: 'Tamil trending blockbuster 2024 hits',   color: '#f59e0b' },
  calm:      { emoji: '😌', label: 'Calm',       query: 'Tamil chill peaceful relaxing melodies',  color: '#06b6d4' },
  fearful:   { emoji: '😌', label: 'Calm',       query: 'Tamil chill peaceful relaxing melodies',  color: '#06b6d4' },
  dark:      { emoji: '💀', label: 'Dark',       query: 'Tamil dark moody raw indie songs',        color: '#a855f7' },
  disgusted: { emoji: '💀', label: 'Dark',       query: 'Tamil dark moody raw indie songs',        color: '#a855f7' },
  neutral:   { emoji: '✨', label: 'Vibing',     query: 'Tamil trending vibes feel good songs',    color: '#ec4899' },
  vibing:    { emoji: '✨', label: 'Vibing',     query: 'Tamil trending vibes feel good songs',    color: '#ec4899' },
};

const GEMINI_STORAGE_KEY = 'craze_gemini_api_key';

/**
 * MoodScanner — Powered by Google Gemini 1.5 Flash Multimodal Vision
 *
 * 1. Takes an instant canvas frame snapshot from the user's camera.
 * 2. Sends the base64 image to Gemini 1.5 Flash Vision.
 * 3. Gemini analyzes facial expression, emotional micro-cues, and vibe.
 * 4. Gemini returns structured JSON: mood tag, confidence, observations, and music query.
 * 5. Free of cost (Google AI Studio Free Tier: 1,500 requests/day).
 */
export const MoodScanner = ({ onMoodPlaylist, onClose }) => {
  const [phase, setPhase] = useState('idle'); // idle | key_setup | camera | scanning | result | manual
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(GEMINI_STORAGE_KEY) || '');
  const [tempKey, setTempKey] = useState('');
  const [detectedMood, setDetectedMood] = useState(null);
  const [geminiReasoning, setGeminiReasoning] = useState('');
  const [error, setError] = useState(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const canvasRef = useRef(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  }, []);

  // Bind camera stream to video tag whenever phase switches to 'camera'
  useEffect(() => {
    if (phase === 'camera' && streamRef.current && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(err => {
        console.warn('Video play error:', err);
      });
    }
  }, [phase]);

  // Clean up camera on unmount
  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const handleStartScanFlow = () => {
    // If no API key configured, prompt the user (or allow manual vibe picker)
    if (!apiKey.trim()) {
      setPhase('key_setup');
    } else {
      startCamera();
    }
  };

  const saveApiKey = (keyToSave) => {
    const trimmed = keyToSave.trim();
    if (!trimmed) return;
    localStorage.setItem(GEMINI_STORAGE_KEY, trimmed);
    setApiKey(trimmed);
    startCamera();
  };

  const startCamera = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
      });
      streamRef.current = stream;
      setPhase('camera');
    } catch (e) {
      console.warn('Camera access error:', e);
      let errMsg = 'Camera access was blocked. Please grant camera permission in your browser.';
      if (e.name === 'NotFoundError' || e.name === 'DevicesNotFoundError') {
        errMsg = 'No webcam found on this device. You can pick your mood below!';
      }
      setError(errMsg);
      setPhase('manual');
    }
  }, []);

  // Capture frame from video element & call Gemini 1.5 Flash Vision API
  const scanMoodWithGemini = useCallback(async () => {
    if (!videoRef.current) return;
    setPhase('scanning');
    setError(null);

    try {
      // 1. Draw current video frame to hidden canvas
      const video = videoRef.current;
      const canvas = canvasRef.current || document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Convert to base64 jpeg
      const base64Data = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
      stopCamera();

      // 2. Call Google Gemini 1.5 Flash Vision API
      const key = apiKey.trim() || localStorage.getItem(GEMINI_STORAGE_KEY);
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;

      const promptText = `
You are an expert AI music DJ and emotional computer-vision analyzer.
Analyze the person's face, facial expression, micro-cues, and vibe in this image.
Respond ONLY with a valid JSON object matching this exact schema:
{
  "mood": "happy" | "sad" | "angry" | "surprised" | "calm" | "dark" | "vibing",
  "confidence": number (1 to 100),
  "reasoning": "short 1-sentence description of the expression/vibe observed",
  "query": "recommended Tamil/Kollywood song search keywords tailored to this mood"
}
Do not include markdown codeblocks or backticks. Return raw JSON.
`;

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: promptText },
                {
                  inline_data: {
                    mime_type: 'image/jpeg',
                    data: base64Data
                  }
                }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.4,
            response_mime_type: 'application/json'
          }
        })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson?.error?.message || `Gemini API error: ${response.status}`);
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      const cleaned = (rawText || '{}').replace(/```json/g, '').replace(/```/g, '').trim();
      const result = JSON.parse(cleaned);

      const moodKey = (result.mood || 'vibing').toLowerCase();
      const matchedConfig = MOOD_CONFIG[moodKey] || MOOD_CONFIG.vibing;

      setDetectedMood({
        ...matchedConfig,
        key: moodKey,
        confidence: result.confidence || 95,
        query: result.query || matchedConfig.query
      });
      setGeminiReasoning(result.reasoning || 'Facial expression and vibe analyzed by Gemini.');
      setPhase('result');
    } catch (err) {
      console.error('Gemini Vision error:', err);
      setError(err.message || 'Gemini Vision analysis failed. Try again or pick manually.');
      setPhase('manual');
    }
  }, [apiKey, stopCamera]);

  const handleMoodSelect = (key) => {
    const mood = MOOD_CONFIG[key] || MOOD_CONFIG.vibing;
    setDetectedMood({ ...mood, key, confidence: 100 });
    setGeminiReasoning(`Manually selected ${mood.label} mode.`);
    setPhase('result');
    stopCamera();
  };

  const handlePlay = () => {
    if (detectedMood) onMoodPlaylist(detectedMood);
  };

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  return (
    <div className="mood-overlay" onClick={handleClose}>
      <div className="mood-modal" onClick={e => e.stopPropagation()}>
        <button className="mood-close" onClick={handleClose}><X size={20} /></button>

        {/* Hidden canvas for taking snapshot */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />

        {/* ── PHASE 1: IDLE / WELCOME ── */}
        {phase === 'idle' && (
          <div className="mood-phase">
            <div className="mood-icon-big">🎭</div>
            <h2>Mood DJ</h2>
            <p className="mood-subtitle">
              Powered by <strong>Google Gemini 1.5 Flash Vision</strong>. Snap a selfie, and Gemini analyzes your emotion to curate an instant Tamil playlist.
            </p>
            <button className="mood-btn-primary" onClick={handleStartScanFlow}>
              <Camera size={18} /> Scan My Mood with Gemini
            </button>
            <button className="mood-btn-secondary" onClick={() => setPhase('manual')}>
              Pick Mood Manually
            </button>
          </div>
        )}

        {/* ── PHASE 2: API KEY SETUP (100% Free) ── */}
        {phase === 'key_setup' && (
          <div className="mood-phase">
            <div style={{ fontSize: '48px', marginBottom: '12px' }}>🔑</div>
            <h2>Enter Gemini API Key</h2>
            <p className="mood-subtitle" style={{ fontSize: '13px', lineHeight: '1.5' }}>
              Gemini Vision is <strong>100% Free</strong> (1,500 calls/day, no credit card required). Get your instant key from Google AI Studio:
            </p>
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noreferrer"
              style={{ display: 'inline-block', color: '#1db954', fontSize: '13px', fontWeight: 700, marginBottom: '16px', textDecoration: 'underline' }}
            >
              Get Free Key at aistudio.google.com ↗
            </a>
            <input
              type="password"
              className="modal-input"
              placeholder="Paste AI Studio API Key (AIzaSy...)"
              value={tempKey}
              onChange={e => setTempKey(e.target.value)}
              style={{ textAlign: 'center', marginBottom: '12px' }}
            />
            <button
              className="mood-btn-primary"
              onClick={() => saveApiKey(tempKey)}
              disabled={!tempKey.trim()}
            >
              <ShieldCheck size={18} /> Save &amp; Start Camera
            </button>
            <button className="mood-btn-secondary" onClick={() => setPhase('manual')} style={{ marginTop: '8px' }}>
              Skip &amp; Pick Mood Manually
            </button>
          </div>
        )}

        {/* ── PHASE 3: LIVE CAMERA VIEWFINDER ── */}
        {phase === 'camera' && (
          <div className="mood-phase">
            <div className="mood-video-container">
              <video ref={videoRef} className="mood-video" autoPlay muted playsInline />
              <div className="mood-video-frame" />
              <div className="mood-video-label">Gemini Vision Ready · Smile or Strike a Vibe!</div>
            </div>
            {error && <p className="mood-error">{error}</p>}
            <button className="mood-btn-primary mood-btn-scan" onClick={scanMoodWithGemini}>
              <Sparkles size={18} /> Analyze with Gemini AI
            </button>
            <button className="mood-btn-secondary" onClick={() => { stopCamera(); setPhase('manual'); }}>
              Pick Manually Instead
            </button>
          </div>
        )}

        {/* ── PHASE 4: GEMINI VISION SCANNING ── */}
        {phase === 'scanning' && (
          <div className="mood-phase mood-loading">
            <Sparkles size={36} className="mood-pulse" style={{ color: '#1db954' }} />
            <p style={{ color: 'white', fontWeight: 700, fontSize: '16px' }}>Gemini 1.5 Flash Analyzing Your Vibe…</p>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.6)', maxWidth: '320px', lineHeight: 1.4 }}>
              Evaluating facial micro-cues, ambient sentiment, and generating optimal audio queries
            </p>
          </div>
        )}

        {/* ── PHASE 5: GEMINI ANALYSIS RESULT ── */}
        {phase === 'result' && detectedMood && (
          <div className="mood-phase mood-result-phase">
            <div className="mood-result-emoji" style={{ background: detectedMood.color + '22', boxShadow: `0 0 40px ${detectedMood.color}33` }}>
              {detectedMood.emoji}
            </div>
            <h2>Gemini detects: <span style={{ color: detectedMood.color }}>{detectedMood.label}</span></h2>
            {detectedMood.confidence && (
              <p className="mood-confidence">{detectedMood.confidence}% Confidence Match</p>
            )}
            {geminiReasoning && (
              <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: '13px', fontStyle: 'italic', margin: '8px 0 16px', background: 'rgba(255,255,255,0.05)', padding: '10px 14px', borderRadius: '10px' }}>
                "{geminiReasoning}"
              </p>
            )}
            <button className="mood-btn-primary" onClick={handlePlay} style={{ background: detectedMood.color }}>
              <Sparkles size={18} /> Play My Gemini Playlist
            </button>
            <button className="mood-btn-secondary" onClick={() => { setDetectedMood(null); setPhase('camera'); startCamera(); }}>
              <RefreshCw size={14} /> Retake Snapshot
            </button>
          </div>
        )}

        {/* ── PHASE 6: MANUAL FALLBACK PICKER ── */}
        {phase === 'manual' && (
          <div className="mood-phase">
            <h2>Select Your Vibe</h2>
            <p className="mood-subtitle">Pick an emotional frequency to generate a custom playlist</p>
            {error && <p className="mood-error" style={{ marginBottom: '8px' }}>{error}</p>}
            <div className="mood-grid">
              {['happy', 'sad', 'angry', 'surprised', 'calm', 'dark', 'vibing'].map((key) => {
                const mood = MOOD_CONFIG[key];
                return (
                  <button
                    key={key}
                    className="mood-chip"
                    onClick={() => handleMoodSelect(key)}
                    style={{ '--mood-color': mood.color }}
                  >
                    <span className="mood-chip-emoji">{mood.emoji}</span>
                    <span>{mood.label}</span>
                  </button>
                );
              })}
            </div>
            <button className="mood-btn-secondary" onClick={handleStartScanFlow} style={{ marginTop: '16px' }}>
              <Camera size={14} /> Use Gemini Vision Camera
            </button>
          </div>
        )}

        {/* Trust & Model Badge */}
        <div className="mood-badge">
          <Sparkles size={11} /> Powered by Google Gemini 1.5 Flash Vision · 100% Free
        </div>
      </div>
    </div>
  );
};

export default MoodScanner;
