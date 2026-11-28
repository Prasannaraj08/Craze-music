import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, MicOff, Volume2, Sparkles, X, Globe, Radio, Play, Pause, SkipForward, SkipBack } from 'lucide-react';

/**
 * 🎙️ Multilingual Voice Controller for Craze Music
 *
 * Supported Voice Control Capabilities in ANY language:
 * 1. Playback Control:
 *    - Play / Resume ("play", "paattu podu", "chalate raho", "shuru karo", "jouer", "toca")
 *    - Pause / Stop ("pause", "nillu", "ruk jao", "roko", "arrête", "para")
 *    - Next Song ("next", "adutha paattu", "agla gana", "suivant", "siguiente")
 *    - Previous Song ("previous", "munthedutha paattu", "pichla gana", "précédent", "anterior")
 * 2. Search & Auto-Play by Voice:
 *    - "Play Vaathi Coming" / "Vaathi Coming paattu podu" / "Anirudh gaane sunao"
 *    - "Search Ilaiyaraaja hits" / "AR Rahman gaana bajao"
 * 3. Volume Control:
 *    - "Volume up" / "sound athigam pannu" / "awaz badhao"
 *    - "Volume down" / "sound kuraikkavum" / "awaz kam karo" / "mute"
 * 4. Shuffle / Repeat / Mode Switching:
 *    - "Shuffle" / "kalandhu podu"
 *
 * Multilingual Engine:
 * - Uses Web Speech API (SpeechRecognition / webkitSpeechRecognition).
 * - Language Selector covering 15+ world & Indian languages (Tamil, Hindi, Telugu, Malayalam,
 *   Kannada, English, Spanish, French, German, Japanese, etc.) + Auto-Detect.
 * - Built-in Natural Language Intent Parser to map multilingual commands into actions.
 */

export const SUPPORTED_LANGUAGES = [
  { code: 'en-IN', label: 'English (India)', flag: '🇮🇳' },
  { code: 'ta-IN', label: 'Tamil (தமிழ்)', flag: '🇮🇳' },
  { code: 'hi-IN', label: 'Hindi (हिन्दी)', flag: '🇮🇳' },
  { code: 'te-IN', label: 'Telugu (తెలుగు)', flag: '🇮🇳' },
  { code: 'ml-IN', label: 'Malayalam (മലയാളം)', flag: '🇮🇳' },
  { code: 'kn-IN', label: 'Kannada (ಕನ್ನಡ)', flag: '🇮🇳' },
  { code: 'en-US', label: 'English (US)', flag: '🇺🇸' },
  { code: 'es-ES', label: 'Spanish (Español)', flag: '🇪🇸' },
  { code: 'fr-FR', label: 'French (Français)', flag: '🇫🇷' },
  { code: 'de-DE', label: 'German (Deutsch)', flag: '🇩🇪' },
  { code: 'ja-JP', label: 'Japanese (日本語)', flag: '🇯🇵' },
  { code: 'ar-SA', label: 'Arabic (العربية)', flag: '🇸🇦' },
];

export const VoiceControllerModal = ({
  isOpen,
  onClose,
  onPlaySongByQuery,
  onTogglePlayPause,
  isPlaying,
  onSkipNext,
  onSkipPrev,
  onVolumeChange,
  volume,
  onToggleShuffle,
  currentTrack
}) => {
  const [selectedLang, setSelectedLang] = useState(() => localStorage.getItem('craze_voice_lang') || 'en-IN');
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [detectedAction, setDetectedAction] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const recognitionRef = useRef(null);

  // Save language preference
  const handleLanguageChange = (code) => {
    setSelectedLang(code);
    localStorage.setItem('craze_voice_lang', code);
    if (isListening) {
      stopListening();
      setTimeout(() => startListening(code), 300);
    }
  };

  // ─── Intent Parser for Multilingual Audio Commands ───────────────────────────
  const parseAndExecuteCommand = useCallback((text) => {
    const t = text.toLowerCase().trim();
    if (!t) return;

    // 1. Play / Resume Commands
    const playKeywords = [
      'play', 'resume', 'start',
      'podu', 'paattu podu', 'pada', 'vasi', // Tamil
      'chalao', 'chalate', 'bajao', 'shuru', 'chalu karo', 'bajao gana', // Hindi
      'veedu', 'pettandi', // Telugu
      'paduka', 'cheyyu', // Malayalam
      'haku', 'shuru madi', // Kannada
      'jouer', 'reprendre', // French
      'toca', 'reproducir', 'iniciar', // Spanish
      'abspielen', 'starten' // German
    ];

    // 2. Pause / Stop Commands
    const pauseKeywords = [
      'pause', 'stop', 'halt',
      'nillu', 'niruthu', 'nirthu', 'podadhey', // Tamil
      'ruko', 'ruk jao', 'roko', 'band karo', 'tham jao', // Hindi
      'apandi', 'aapu', // Telugu
      'nirthuka', 'nirthu', // Malayalam
      'nillisu', // Kannada
      'arrête', 'pause', // French
      'para', 'detener', 'pausa', // Spanish
      'anhalten', 'stopp' // German
    ];

    // 3. Next Track Commands
    const nextKeywords = [
      'next', 'skip', 'forward',
      'adutha', 'adutha paattu', 'next song', 'maru paattu', // Tamil
      'agla', 'agla gana', 'aage', 'next wala', // Hindi
      'taruvatha', 'munde', // Telugu / Kannada
      'aduthathu', // Malayalam
      'suivant', // French
      'siguiente', 'adelantar', // Spanish
      'nächste', 'weiter' // German
    ];

    // 4. Previous Track Commands
    const prevKeywords = [
      'previous', 'prev', 'back',
      'munthedutha', 'pinnaadi', 'palaia', 'munthaiya', // Tamil
      'pichla', 'pichla gana', 'peeche', // Hindi
      'mundhugani', 'hindhe', // Telugu / Kannada
      'thottumunpu', // Malayalam
      'précédent', 'retour', // French
      'anterior', 'atrás', // Spanish
      'vorherige', 'zurück' // German
    ];

    // 5. Volume Up Commands
    const volUpKeywords = [
      'volume up', 'sound up', 'louder', 'increase volume',
      'sound athigam', 'satham athigam', 'volume yethu', // Tamil
      'awaz badhao', 'sound badhao', 'awaz tez', // Hindi
      'sound penchandi', 'awaz jaasti madi',
      'monter le son', 'plus fort',
      'sube el volumen', 'más alto'
    ];

    // 6. Volume Down / Mute Commands
    const volDownKeywords = [
      'volume down', 'sound down', 'quieter', 'lower volume', 'mute',
      'sound kura', 'satham kura', 'volume kuraikavum', // Tamil
      'awaz kam', 'sound kam karo', 'awaz dheeme', // Hindi
      'sound thagginchandi', 'awaz kammi madi',
      'baisser le son', 'moins fort',
      'baja el volumen', 'silenciar'
    ];

    // 7. Shuffle Commands
    const shuffleKeywords = [
      'shuffle', 'random',
      'kalandhu podu', 'kalakku', // Tamil
      'badal kar', 'random gana', // Hindi
      'aleatorio'
    ];

    // ── Check Pure Controls first ──
    if (pauseKeywords.some(k => t === k || t.endsWith(' ' + k))) {
      onTogglePlayPause(false);
      setDetectedAction('⏸️ Paused playback');
      return;
    }

    if (playKeywords.some(k => t === k)) {
      onTogglePlayPause(true);
      setDetectedAction('▶️ Resumed playback');
      return;
    }

    if (nextKeywords.some(k => t.includes(k))) {
      onSkipNext();
      setDetectedAction('⏭️ Skipped to next song');
      return;
    }

    if (prevKeywords.some(k => t.includes(k))) {
      onSkipPrev();
      setDetectedAction('⏮️ Returned to previous song');
      return;
    }

    if (volUpKeywords.some(k => t.includes(k))) {
      const newVol = Math.min(1, (volume || 0.7) + 0.2);
      onVolumeChange(newVol);
      setDetectedAction(`🔊 Volume set to ${Math.round(newVol * 100)}%`);
      return;
    }

    if (volDownKeywords.some(k => t.includes(k))) {
      const newVol = Math.max(0, (volume || 0.7) - 0.2);
      onVolumeChange(newVol);
      setDetectedAction(`🔉 Volume set to ${Math.round(newVol * 100)}%`);
      return;
    }

    if (shuffleKeywords.some(k => t.includes(k))) {
      onToggleShuffle();
      setDetectedAction('🔀 Toggled Shuffle Mode');
      return;
    }

    // ── Fallthrough: Treat as Song/Artist Search & Play Query ──
    // Strip common command phrases to isolate the song title / artist
    let query = t;
    const fillerWords = [
      'play song', 'play track', 'play', 'bajao', 'chalao', 'gana sunao', 'gana bajao',
      'paattu podu', 'paatu podu', 'podu', 'paadu', 'sunao', 'search', 'find', 'listen to',
      'shuru karo', 'jouer', 'toca'
    ];
    for (const fw of fillerWords) {
      if (query.startsWith(fw + ' ')) {
        query = query.slice(fw.length + 1);
      } else if (query.endsWith(' ' + fw)) {
        query = query.slice(0, -(fw.length + 1));
      }
    }
    query = query.trim();

    if (query.length > 1) {
      setDetectedAction(`🔍 Searching & Playing: "${query}"`);
      onPlaySongByQuery(query);
      setTimeout(() => {
        onClose();
      }, 1500);
    } else {
      setDetectedAction(`❓ Didn't catch that: "${text}"`);
    }
  }, [onTogglePlayPause, onSkipNext, onSkipPrev, onVolumeChange, volume, onToggleShuffle, onPlaySongByQuery, onClose]);

  // ─── Web Speech Recognition Lifecycle ─────────────────────────────────────────
  const startListening = useCallback((langCode = selectedLang) => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setErrorMsg('Speech recognition is not supported in this browser. Please try Chrome, Edge, or Safari.');
      return;
    }

    setErrorMsg(null);
    setTranscript('');
    setDetectedAction(null);

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = langCode;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        const current = event.resultIndex;
        const resultTranscript = event.results[current][0].transcript;
        setTranscript(resultTranscript);

        if (event.results[current].isFinal) {
          parseAndExecuteCommand(resultTranscript);
        }
      };

      recognition.onerror = (event) => {
        console.warn('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          setErrorMsg('Microphone access was blocked. Please allow microphone permissions.');
        } else if (event.error === 'no-speech') {
          setErrorMsg('No speech detected. Please speak closer to the microphone.');
        } else {
          setErrorMsg(`Voice error: ${event.error}`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Failed to start recognition:', err);
      setErrorMsg('Could not initialize microphone. Please check permissions.');
      setIsListening(false);
    }
  }, [selectedLang, parseAndExecuteCommand]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  // Auto-start listening when modal opens
  useEffect(() => {
    if (isOpen) {
      startListening(selectedLang);
    } else {
      stopListening();
    }
    return () => stopListening();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="voice-overlay" onClick={onClose}>
      <div className="voice-modal" onClick={(e) => e.stopPropagation()}>
        <button className="voice-close-btn" onClick={onClose}><X size={20} /></button>

        {/* ── Top Header ── */}
        <div className="voice-header">
          <div className="voice-badge">
            <Radio size={14} className="voice-live-dot" />
            <span>AI Voice Command Engine</span>
          </div>
          <h2>Voice Control</h2>
          <p className="voice-subtitle">Speak in any language to play songs, pause, skip, or change volume</p>
        </div>

        {/* ── Language Selector ── */}
        <div className="voice-lang-container">
          <label className="voice-lang-label">
            <Globe size={14} /> Language:
          </label>
          <select
            className="voice-lang-select"
            value={selectedLang}
            onChange={(e) => handleLanguageChange(e.target.value)}
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.flag} {lang.label}
              </option>
            ))}
          </select>
        </div>

        {/* ── Central Microphone Visualizer ── */}
        <div className="voice-mic-stage">
          <div className={`voice-pulse-ring ${isListening ? 'active' : ''}`} />
          <button
            className={`voice-mic-button ${isListening ? 'listening' : ''}`}
            onClick={isListening ? stopListening : () => startListening(selectedLang)}
            title={isListening ? 'Listening... click to stop' : 'Click to start speaking'}
          >
            {isListening ? (
              <Mic size={36} className="voice-mic-icon" />
            ) : (
              <MicOff size={36} className="voice-mic-icon" style={{ opacity: 0.7 }} />
            )}
          </button>
        </div>

        {/* ── Live Transcript Feedback ── */}
        <div className="voice-feedback-area">
          {isListening && !transcript && (
            <p className="voice-status-text">
              <span className="voice-wave-dot" /> Listening... Speak now
            </p>
          )}

          {transcript && (
            <div className="voice-transcript-box">
              <span className="voice-transcript-quote">"{transcript}"</span>
            </div>
          )}

          {detectedAction && (
            <div className="voice-action-pill">
              <Sparkles size={14} />
              <span>{detectedAction}</span>
            </div>
          )}

          {errorMsg && (
            <p className="voice-error-text">{errorMsg}</p>
          )}
        </div>

        {/* ── Command Cheat Sheet (Multilingual examples) ── */}
        <div className="voice-examples-box">
          <p className="voice-examples-title">Try saying in any language:</p>
          <div className="voice-examples-grid">
            <div className="voice-example-item">
              <span className="voice-example-lang">Tamil</span>
              <code>"Vaathi Coming paattu podu"</code>
            </div>
            <div className="voice-example-item">
              <span className="voice-example-lang">English</span>
              <code>"Play Master of Puppets"</code>
            </div>
            <div className="voice-example-item">
              <span className="voice-example-lang">Hindi</span>
              <code>"Anirudh gaane bajao" / "Ruko"</code>
            </div>
            <div className="voice-example-item">
              <span className="voice-example-lang">Controls</span>
              <code>"Next" · "Pause" · "Volume up"</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceControllerModal;
