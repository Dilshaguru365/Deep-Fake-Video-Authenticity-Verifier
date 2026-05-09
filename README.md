# DeepVerify — Deepfake Video Authenticity Verifier

An AI-powered web application that detects deepfake and AI-generated videos using a multi-method analysis pipeline.

## Features

- Upload and analyze videos (MP4, AVI, MOV up to 500MB)
- EfficientNetB0 deep learning model for facial analysis
- FFT frequency analysis to detect AI texture artifacts
- Temporal consistency analysis for motion anomalies
- JWT-secured user authentication
- Per-frame anomaly scoring with visual chart
- Plain-English analysis report with risk levels
- Dashboard with analysis history and stats
- Profile management

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.11, Flask, SQLAlchemy, SQLite |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4 |
| ML | TensorFlow/Keras, EfficientNetB0, OpenCV |
| Auth | Flask-JWT-Extended |

## Detection Pipeline

The system uses a 3-method ensemble:

1. **Deep Learning (40%)** — EfficientNetB0 on face crops (Haar cascade), 20 sampled frames
2. **FFT Frequency Analysis (40%)** — Detects AI texture artifacts via spectral analysis
3. **Temporal Consistency (20%)** — Detects unnaturally smooth motion patterns

Threshold: `combined score > 0.42` → **FAKE**, otherwise **REAL**

## Setup

### Backend
```bash
python -m venv venv
pip install -r requirements.txt
cp .env.example .env        # fill in secret keys
python app.py               # runs on http://127.0.0.1:5000
```

### Frontend
```bash
cd frontend
npm install
npm run dev                 # runs on http://localhost:5173
```

## Environment Variables

| Variable | Description |
|---|---|
| `SECRET_KEY` | Flask session secret key |
| `JWT_SECRET_KEY` | JWT signing key |

## Project Structure

```
Deepfake-Verifier/
├── app.py                  # Flask app factory
├── models.py               # SQLAlchemy models
├── ml_model.py             # ML inference pipeline
├── train_model.py          # Model training script
├── routes/
│   ├── auth.py             # Auth endpoints
│   ├── video.py            # Video upload endpoints
│   └── analysis.py         # Analysis endpoints
└── frontend/
    └── src/
        ├── pages/          # React pages
        ├── components/     # Shared components
        └── api.ts          # API client
```

---

© 2026 DeepVerify — Advanced Deepfake Detection Technology

## Security

- All API endpoints protected with JWT Bearer tokens
- Passwords hashed with Werkzeug PBKDF2
- Ownership checks on every resource endpoint
- Uploaded filenames sanitized with secure_filename
- Secret keys loaded from environment variables
- Auto-redirect to login on token expiry (401)

## Changelog

### v0.3 (May 2026)
- Profile page with name and password management
- Re-analyze button for existing videos
- Delete video with file cleanup
- Password visibility toggle on login and register
- Plain-English analysis report with risk levels
- Per-frame anomaly line chart with Recharts
- Dashboard stats cards
- Video thumbnail preview in history
- Auto logout on JWT expiry
