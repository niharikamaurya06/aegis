# AEGIS & AutoShield — Image Safety & Protection Platform

**AEGIS / AutoShield** is an image-safety platform built for deepfake detection, formal fraud reporting, and perceptual image immunization.

---

## Repository Structure

```
aegis1/
├── backend/          # FastAPI Python backend (Detection, ELA, Immunization, Reports)
├── frontend/         # React Vite Web frontend
├── mobile/           # React Native / Expo cross-platform Mobile & Web app (AutoShield)
├── docs/             # Documentation (MODEL_SWAP.md)
└── docker-compose.yml
```

---

## Quick Start Guide

### 1. Mobile & Expo Web App (AutoShield)

```bash
cd mobile

# Install mobile dependencies
npm install

# Option A: Run in Web Browser via Expo Web
npm run web

# Option B: Run on Mobile Emulator or Physical Device via Expo Go
npm run start
```

- **Expo Web**: Runs in browser at `http://localhost:8081` or `http://localhost:19006`
- **Expo Go App**: Scan the QR code with your iPhone (Camera) or Android (Expo Go app)

---

### 2. Backend Server (FastAPI)

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
- **Backend API**: `http://localhost:8000`
- **Swagger Docs**: `http://localhost:8000/docs`

---

### 3. Docker Compose (Backend + Web)

```bash
docker-compose up --build
```
- **Web Frontend**: `http://localhost:3000`
- **Backend API**: `http://localhost:8000`

---

## Mobile Application Features (AutoShield)

1. **Home Screen (`app/index.jsx`)**:
   - Utilitarian module cards for Immunize, Detect, and Report.
   - Uncertainty notice explaining that AI-derived results are statistical estimates.

2. **Immunize Screen (`app/immunize.jsx`)**:
   - Photo selection via Camera / Gallery with `expo-image-picker`.
   - Before / After image preview toggle.
   - Plain-language non-absolute protection strength label:
     *"Protection strength: Moderate — may be reduced by screenshots or heavy re-encoding."*
   - Save / Download action.

3. **Detect Screen (`app/detect.jsx`)**:
   - Image picker and processing progress state.
   - Categorized Confidence Band (*Low / Moderate / High likelihood of AI editing*) instead of a bare percentage.
   - Error Level Analysis (ELA) heatmap viewer.
   - Short explanation with stated model limitations.
   - Quick jump to Report Fraud if manipulation is flagged.

4. **Report Screen (`app/report.jsx`)**:
   - Multi-step guided wizard (Intake Form → Evidence Checklist → PDF Generation & Platform Portals).
   - Offline-cached platform links (Instagram, X, Facebook, YouTube) and legal provisions (India IT Act 2000 & BNS 2023).

---

## Documentation
- See [`docs/MODEL_SWAP.md`](file:///d:/Niharika%20Maurya-D/COLLEGE/aegis/aegis1/docs/MODEL_SWAP.md) for swapping ML classifier or immunizer models.
