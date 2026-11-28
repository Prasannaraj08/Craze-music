import React, { useState, useEffect } from 'react';
import { Clock, Lock, Unlock, Plus, X, Search, Play, Gift } from 'lucide-react';

/**
 * Music Time Capsule — lock songs + a personal note for a future date.
 *
 * Novel feature: NO existing music or social platform offers the concept
 * of a time-locked music playlist that "unseals" on a chosen future date,
 * revealing a personal message from past-you alongside a curated tracklist.
 *
 * Data is stored locally in localStorage (privacy-first, zero-cost).
 */

const CAPSULE_KEY = 'musicTimeCapsules';

const loadCapsules = () => {
  try { return JSON.parse(localStorage.getItem(CAPSULE_KEY) || '[]'); }
  catch { return []; }
};

const saveCapsules = (capsules) => {
  try { localStorage.setItem(CAPSULE_KEY, JSON.stringify(capsules)); }
  catch (e) { console.error('Failed to save capsule:', e); }
};

// ─── Capsule List (shown in sidebar) ──────────────────────────────────────────
export const TimeCapsuleList = ({ onOpenCapsule, onCreateNew }) => {
  const [capsules, setCapsules] = useState(loadCapsules);
  const [now, setNow] = useState(() => Date.now());

  // Refresh every 60s to check unlock status
  useEffect(() => {
    const refresh = () => {
      setCapsules(loadCapsules());
      setNow(Date.now());
    };
    const timer = setInterval(refresh, 60000);
    window.addEventListener('capsule-created', refresh);
    return () => { clearInterval(timer); window.removeEventListener('capsule-created', refresh); };
  }, []);

  if (capsules.length === 0) {
    return (
      <div className="tc-list">
        <div className="tc-header">
          <Gift size={16} />
          <h3>Time Capsules</h3>
          <button className="tc-create-btn" onClick={onCreateNew} title="Create Capsule">
            <Plus size={16} />
          </button>
        </div>
        <p className="tc-empty">Lock songs for your future self — a feature no other music app has ✨</p>
      </div>
    );
  }

  return (
    <div className="tc-list">
      <div className="tc-header">
        <Gift size={16} />
        <h3>Time Capsules</h3>
        <button className="tc-create-btn" onClick={onCreateNew} title="Create Capsule">
          <Plus size={16} />
        </button>
      </div>
      {capsules.map(c => {
        const isUnlocked = now >= c.unlockDate;
        const timeLeft = c.unlockDate - now;
        const daysLeft = Math.max(0, Math.ceil(timeLeft / 86400000));
        const hoursLeft = Math.max(0, Math.ceil(timeLeft / 3600000));
        const timeStr = daysLeft > 0 ? `${daysLeft}d` : `${hoursLeft}h`;
        return (
          <div
            key={c.id}
            className={`tc-item ${isUnlocked ? 'tc-unlocked' : 'tc-locked'}`}
            onClick={() => isUnlocked ? onOpenCapsule(c) : null}
            title={isUnlocked ? 'Click to open!' : `Locked until ${new Date(c.unlockDate).toLocaleDateString('en-IN')}`}
          >
            <div className={`tc-icon ${isUnlocked ? 'tc-icon-unlocked' : ''}`}>
              {isUnlocked ? <Unlock size={16} style={{ color: '#1db954' }} /> : <Lock size={16} />}
            </div>
            <div className="tc-info">
              <div className="tc-name">{c.name}</div>
              <div className="tc-meta">
                {isUnlocked
                  ? `🎉 Unlocked! ${c.songs.length} song${c.songs.length !== 1 ? 's' : ''}`
                  : `🔒 Opens in ${timeStr} · ${c.songs.length} song${c.songs.length !== 1 ? 's' : ''}`
                }
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ─── Create Capsule Modal ─────────────────────────────────────────────────────
export const CreateCapsuleModal = ({ onClose, onCreate, fetchSongs }) => {
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [unlockDate, setUnlockDate] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState([]);
  const [searching, setSearching] = useState(false);

  // Debounced song search
  useEffect(() => {
    if (!searchQ.trim()) { setResults([]); return; }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const songs = await fetchSongs(searchQ, 8);
        setResults(songs);
      } catch (e) { console.error('Capsule search error:', e); }
      finally { setSearching(false); }
    }, 500);
    return () => clearTimeout(t);
  }, [searchQ, fetchSongs]);

  const toggleSong = (song) => {
    setSelected(prev =>
      prev.some(s => s.id === song.id)
        ? prev.filter(s => s.id !== song.id)
        : [...prev, song]
    );
  };

  const handleCreate = () => {
    if (!name.trim() || !unlockDate || selected.length === 0) return;
    const capsule = {
      id: `tc-${Date.now()}`,
      name: name.trim(),
      note: note.trim(),
      unlockDate: new Date(unlockDate + 'T00:00:00').getTime(),
      songs: selected,
      createdAt: Date.now(),
    };
    const existing = loadCapsules();
    saveCapsules([...existing, capsule]);
    window.dispatchEvent(new Event('capsule-created'));
    onCreate(capsule);
    onClose();
  };

  const minDate = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const isValid = name.trim() && unlockDate && selected.length > 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box tc-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 style={{ fontSize: '20px', fontWeight: 800 }}>🎁 Create Time Capsule</h2>
          <button onClick={onClose} className="control-btn" style={{ fontSize: '22px', lineHeight: 1 }}>×</button>
        </div>

        <input
          className="modal-input"
          placeholder="Capsule name (e.g., 'Summer 2024 Vibes')"
          value={name}
          onChange={e => setName(e.target.value)}
          autoFocus
        />

        <textarea
          className="modal-input tc-note-input"
          placeholder="Leave a note to your future self… (optional)"
          value={note}
          onChange={e => setNote(e.target.value)}
          rows={3}
        />

        <div className="tc-date-row">
          <label className="tc-date-label">
            <Clock size={14} /> Opens on:
          </label>
          <input
            type="date"
            className="modal-input tc-date-picker"
            value={unlockDate}
            onChange={e => setUnlockDate(e.target.value)}
            min={minDate}
          />
        </div>

        <div className="modal-search-wrap" style={{ position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input
            className="modal-input"
            placeholder="Search songs to seal inside…"
            value={searchQ}
            onChange={e => setSearchQ(e.target.value)}
            style={{ paddingLeft: '36px' }}
          />
        </div>

        {searching && <p style={{ color: 'var(--text-secondary)', fontSize: '13px', padding: '4px 0' }}>Searching…</p>}

        {results.length > 0 && (
          <div className="modal-song-list">
            <p className="modal-section-label">Results</p>
            {results.map(song => {
              const picked = selected.some(s => s.id === song.id);
              return (
                <div key={song.id} className={`modal-song-row ${picked ? 'modal-song-picked' : ''}`} onClick={() => toggleSong(song)}>
                  <img src={song.image} alt={song.title} className="modal-song-img" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="modal-song-title">{song.title}</div>
                    <div className="modal-song-artist">{song.artist}</div>
                  </div>
                  <div style={{ color: picked ? '#1db954' : 'var(--text-secondary)', fontSize: '18px', fontWeight: 700 }}>
                    {picked ? '✓' : '+'}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {selected.length > 0 && (
          <p style={{ color: '#1db954', fontSize: '13px', marginTop: '8px', fontWeight: 600 }}>
            🎵 {selected.length} song{selected.length !== 1 ? 's' : ''} sealed
          </p>
        )}

        <button
          className="modal-create-btn tc-seal-btn"
          onClick={handleCreate}
          disabled={!isValid}
          style={isValid ? { background: 'linear-gradient(135deg, #f59e0b, #d97706)' } : undefined}
        >
          🔒 Seal Time Capsule
        </button>
      </div>
    </div>
  );
};

// ─── Capsule Open View (unlock animation + note reveal + play) ────────────────
export const CapsuleOpenView = ({ capsule, onPlay, onClose }) => {
  if (!capsule) return null;

  const createdDate = new Date(capsule.createdAt).toLocaleDateString('en-IN', {
    year: 'numeric', month: 'long', day: 'numeric'
  });

  return (
    <div className="modal-overlay tc-open-overlay" onClick={onClose}>
      <div className="tc-open-modal" onClick={e => e.stopPropagation()}>
        <button className="mood-close" onClick={onClose}><X size={20} /></button>

        <div className="tc-open-header">
          <div className="tc-open-gift">🎁</div>
          <h2 style={{ color: 'white', fontSize: '22px', fontWeight: 800 }}>Time Capsule Unlocked!</h2>
          <p className="tc-open-name">{capsule.name}</p>
          <p className="tc-open-date">Sealed on {createdDate}</p>
        </div>

        {capsule.note && (
          <div className="tc-open-note">
            <p className="tc-open-note-label">A note from past you:</p>
            <p className="tc-open-note-text">"{capsule.note}"</p>
          </div>
        )}

        <div className="tc-open-songs">
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '12px' }}>
            {capsule.songs.length} song{capsule.songs.length !== 1 ? 's' : ''} inside
          </p>
          {capsule.songs.map(song => (
            <div key={song.id} className="tc-open-song">
              <img src={song.image} alt={song.title} />
              <div style={{ minWidth: 0 }}>
                <div style={{ color: 'white', fontSize: '14px', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{song.title}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{song.artist}</div>
              </div>
            </div>
          ))}
        </div>

        <button className="mood-btn-primary" onClick={() => onPlay(capsule.songs)} style={{ background: '#f59e0b', marginTop: '16px' }}>
          <Play size={18} /> Play All Songs
        </button>
        <button className="mood-btn-secondary" onClick={onClose} style={{ marginTop: '8px' }}>
          Close
        </button>
      </div>
    </div>
  );
};
