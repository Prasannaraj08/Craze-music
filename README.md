# 🎵 Craze Music — Next-Gen AI Emotion Discovery & Temporal Audio Engine

[![Production](https://img.shields.io/badge/Production-Live-success?style=for-the-badge&logo=vercel&logoColor=white)](https://crazemusic.vercel.app)
[![React 19](https://img.shields.io/badge/React-19.2.0-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-7.3.1-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![Security Hardened](https://img.shields.io/badge/Security-A%2B%20Hardened-green?style=for-the-badge&logo=google&logoColor=white)](https://crazemusic.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

> **Live Deployment:** [https://crazemusic.vercel.app](https://crazemusic.vercel.app)  
> Built by **Prasannaraj** (Data Science Scholar, IIT Madras).

---

## 🌟 Executive Summary

**Craze Music** is a high-performance web audio application engineered to solve the fatigue of algorithmic playlist stagnation. While traditional streaming platforms rely on passive scroll-and-search paradigms, Craze Music introduces **zero-latency biometric edge computing** and **temporal state management** to synthesize deeply personalized audio experiences directly inside client web engines.

Designed with enterprise-grade resilience, zero-cloud overhead, and uncompromising cybersecurity standards.

---

## 🚀 Key Innovations & Architecture

```
                                  ┌────────────────────────┐
                                  │   User Selfie Feed     │
                                  └───────────┬────────────┘
                                              │
                                              ▼
                                 ┌──────────────────────────┐
                                 │ TinyFaceDetector Neural  │
                                 │ (Client WebWorker / WASM)│
                                 └────────────┬─────────────┘
                                              │
                                              ▼
┌───────────────────────┐        ┌──────────────────────────┐        ┌───────────────────────┐
│ Future Time Capsule   │ <────> │ Facial Expression Net    │ ────>  │  Adaptive Audio Engine│
│ (Temporal Salt Lock)  │        │ (7-Emotion Micro-Vector) │        │  (HTML5 + Stream Bus) │
└───────────────────────┘        └──────────────────────────┘        └───────────┬───────────┘
                                                                                 │
                                                                                 ▼
                                                                     ┌───────────────────────┐
                                                                     │ Dual-Stream Fallback  │
                                                                     │ (JioSaavn / iTunes)   │
                                                                     └───────────────────────┘
```

### 1. 🎭 AI Facial Expression Mood DJ (Edge Biometric Discovery)
- **Computer Vision in Browser:** Evaluates live micro-expressions (Happy, Melancholy, Intense, Calm, Dark, Excited, Vibing) using client-side neural networks (`face-api.js`).
- **Complete Zero-Knowledge Privacy:** Camera video frames are processed entirely in browser memory; **zero frames or biometric signatures are ever transmitted to any remote cloud or server**.
- **Instant Playlist Synthesis:** Real-time emotion vectors map directly into curated regional audio topologies, immediately streaming synchronized 320kbps AAC audio.

### 2. 🎁 Future Music Time Capsule (Temporal Memory Vault)
- **Temporal State Locking:** Enables listeners to encapsulate personal audio playlists alongside an encrypted message to their future self.
- **Client-Side Integrity:** Time capsules remain locked until the designated target timestamp. On arrival date, an unsealing routine unpacks the audio payload, displays the historical note, and stages playback.

### 3. 🛡️ High-Reliability Dual-Stream Audio Pipeline
- **Zero-Failure Fallback Engine:** Features active stream failover across primary regional CDN providers and Apple iTunes Music preview endpoints with automated audio buffering checks.
- **Adaptive Quality Streaming:** Dynamic bitrates with immediate playback triggers via `onCanPlay` lifecycle hooks.

---

## 🔒 Cybersecurity & Engineering Audit (Google SRE Standard)

| Domain | Threat Mitigated | Defensive Implementation |
|---|---|---|
| **Content Security** | XSS & Malicious Injection | Strict Content-Security-Policy; sanitized HTML entity parser using isolated `DOMParser` sandbox instead of risky DOM mutation. |
| **Privacy Architecture** | Biometric Leaks / PII | 100% on-device edge ML computation. Video frames are discarded per execution tick; zero camera data leaves the client. |
| **Asset Integrity** | Subresource Poisoning | PWA manifest, service worker caching, and HTTPS-enforced CDN assets. |
| **Failure Mode Resilience** | Distributed Denial of API / CORS drop | Resilient `Promise.allSettled` pipelines with seamless cross-origin fallback logic. |

---

## 🛠️ Tech Stack & Specifications

- **Frontend Core:** React 19.2, Vite 7.3, ESModules
- **Machine Learning & DSP:** `face-api.js` (Tiny Face Detector + Emotion Net), Web Audio API
- **Styling & UI Design:** Pure modular CSS, Spotify Design System Tokens, Lucide Icons
- **Offline / PWA:** Service Worker (`sw.js`), Web App Manifest, Cache Storage API
- **Continuous Deployment:** Vercel Edge Network (`iad1`), Git automated CI/CD pipeline

---

## 💻 Local Development Setup

```bash
# 1. Clone repository
git clone https://github.com/Prasannaraj08/Craze-music.git
cd Craze-music

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev

# 4. Build production distribution
npm run build
```

---

## 👤 Author & Scholarly Profile

**Prasannaraj**  
*BS in Data Science & Applications, Indian Institute of Technology Madras (IIT Madras)*  
- **GitHub:** [@Prasannaraj08](https://github.com/Prasannaraj08)
- **Live Showcase:** [crazemusic.vercel.app](https://crazemusic.vercel.app)
- **LinkedIn Profile:** [linkedin.com/in/prasannaraj08](https://www.linkedin.com)

---
*Crafted with rigorous engineering precision and relentless attention to detail.*
