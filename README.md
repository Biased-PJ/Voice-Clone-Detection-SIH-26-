# D.O.O.M. — Voice Clone Detection & Threat Intelligence

**D.O.O.M.** (Deepfake & Oscillatory Origin Monitor) by **Team Ravers** is a full-stack voice security platform for detecting AI-generated voice clones, analyzing live and recorded phone audio, and scoring multilingual scam intent.

---

## Key Features

- **Live Call Analysis**: Real-time microphone streaming over WebSockets with live pitch/waveform monitoring, speech-to-text transcription, rolling synthetic-voice and scam risk scores, and a **Safe Word / Callback Alert** overlay when high risk is detected.
- **Recorded Audio Forensics**: Upload `WAV`, `MP3`, `M4A`, `FLAC`, or `OGG` files for overlapping sliding-window DNN scoring, acoustic diagnostics, a **Timestamped Clone Heatmap** (2s risk windows), and exportable **PDF forensic dossiers** with a verification fingerprint and QR matrix.
- **Verify This Caller (Voiceprint Challenge)**: Upload or record a 5-second reference voice clip to compare **Voiceprint Match %** against **Synthetic Clone Risk %** side-by-side.
- **Side-by-Side "Real vs. Clone" Demo Lab**: Interactive visual comparison of authentic human speech vs. AI-cloned voice artifacts with animated spectrograms and pitch-jitter readouts.
- **Call Intelligence & History**: Inspect transcripts, flagged scam indicators, risk breakdowns, and authenticated session history.
- **Multilingual Scam Scoring**: Deterministic rule-based + co-occurrence scoring across **English, Hindi, Bengali, Marathi, Telugu, and Tamil** (with optional Gemini blending).
- **Threat Map**: Interactive visualization of threat hubs across India *(uses simulated telemetry for demonstration)*.
- **Dual Theme UI**: Sharp, high-contrast **Doom Dark** (two-tone green) and **Cream Mode** across all pages, with mobile performance optimizations.
- **Authentication**: Mandatory login gate supporting email/password and **Google OAuth via Supabase**, exchanged seamlessly for backend JWTs, plus an **Operator Profile** view in the sidebar.
- **3D Intro Experience**: Scroll-driven Three.js / GSAP landing experience in `frontend/doom/` featuring a brightly lit interactive Feature Gauntlet and automatic `LOG IN` → `DASHBOARD` switching when signed in.

---

## Project Structure

```text
├── backend/                     # FastAPI backend & ML services
│   ├── app/
│   │   ├── api/                 # auth, analyse, calls endpoints
│   │   ├── ml_assets/           # Pretrained DNN weights & replay buffer
│   │   └── services/            # ml_service, speech_to_text, scam_score_service, risk_engine
│   ├── scripts/
│   │   ├── evaluate_voice_model.py  # Accuracy, Precision, Recall, F1, ROC-AUC, EER
│   │   └── train_cnn_detector.py    # 2D CNN log-mel spectrogram trainer
│   └── requirements.txt
├── frontend/                    # React + TypeScript + Vite application
│   ├── doom/                    # 3D D.O.O.M. intro & About page
│   └── src/                     # Dashboard, Live/Recorded Analysis, Call Intelligence, Auth
├── package.json                 # Root scripts forwarding to frontend/doom & frontend
├── vercel.json                  # Unified Vercel build configuration
└── render.yaml                  # Backend Render deployment config
```

---

## Local Setup

### 1. Backend (FastAPI)

```bash
cd backend
cp .env.example .env   # Fill in MONGO_URI, JWT_SECRET, SUPABASE_URL, SUPABASE_ANON_KEY
python -m venv .venv
source .venv/bin/activate   # Windows PowerShell: .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

> **Note:** `ffmpeg` must be installed and available on `PATH` for browser WebM/Opus decoding and non-WAV uploads.

### 2. Frontend (3D Intro + React/TS App)

From the repository root:

```bash
cp frontend/.env.example frontend/.env   # Set VITE_API_BASE_URL, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
npm --prefix frontend/doom install
npm --prefix frontend install

# Run the D.O.O.M. 3D intro (port 5173)
npm run dev

# Run the React/TS app (port 3000)
npm run dev:app

# Build both frontends
npm run build
```

---

## Environment Variables

### `backend/.env`
- `MONGO_URI` — MongoDB connection string
- `DB_NAME` — Database name
- `JWT_SECRET` — Secret key for signing backend JWTs
- `CORS_ALLOWED_ORIGINS` — Comma-separated allowed frontend origins
- `SUPABASE_URL` & `SUPABASE_ANON_KEY` — Required for Supabase Google OAuth verification
- `WHISPER_MODEL` *(optional)* — Whisper model size (`base`, `small`, `medium`)
- `ENABLE_GEMINI_SCORING` & `GEMINI_API_KEY` *(optional)* — Enable Gemini blending for scam scoring

### `frontend/.env`
- `VITE_API_BASE_URL` — FastAPI backend URL (`http://localhost:8000` in dev)
- `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` — Required for Google OAuth sign-in
- `VITE_DOOM_URL` *(optional)* — Override landing page URL

---

## ML Evaluation & Training

Evaluate the voice-clone detector on a folder containing `real/` and `fake/` audio subfolders:

```bash
python backend/scripts/evaluate_voice_model.py --data-dir path/to/dataset
```

Train the upgraded 2D CNN log-mel spectrogram model:

```bash
python backend/scripts/train_cnn_detector.py --data-dir path/to/dataset --epochs 20
```

---

## License

© 2027 D.O.O.M. · Team Ravers. All rights reserved.
