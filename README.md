# AEGIS — Image Safety & Protection Platform

**AEGIS** is a responsive web & mobile-browser image-safety platform built for perceptual image immunization (`JND-SR-DCT-Shield`), deepfake detection (`EfficientNet-B0 + ELA`), and formal fraud reporting.

---

## Repository Structure

```
aegis1/
├── .github/workflows/  # GitHub Pages deployment workflow for frontend/
├── backend/            # FastAPI backend (Detect, Immunize, Report)
│   ├── app/            # API routes, config, DB models, services, storage
│   ├── models/         # Local ML checkpoints (e.g. models/detect/efficientnet_b0_best.pth)
│   ├── jnd_sr_shield.py# Vendored JND-SR-DCT-Shield engine (SD VAE DCT-PGD)
│   ├── server.py       # Single-worker ASGI entrypoint exposing merged app
│   ├── run_one.py      # Single-image GPU/CPU CLI diagnostic script
│   ├── test_server.py  # Async Immunize API test (AEGIS_STUB=1)
│   ├── test_shield.py  # JND-SR-DCT-Shield unit & failure-injection tests
│   └── tests/          # Pytest suite (test_detect.py)
├── frontend/           # Responsive React + Vite web & phone app (GitHub Pages ready)
├── scripts/            # CLI scripts
├── docs/               # Documentation (MODEL_SWAP.md)
└── docker-compose.yml
```

---

## Quick Start Guide

### 1. Backend Dependencies & GPU Setup (Windows / PowerShell)

```powershell
pip install diffusers transformers accelerate pillow numpy fastapi uvicorn python-multipart
pip uninstall -y torch torchvision
# Use cu124 on newer drivers, or cu118 on CUDA 11.7 drivers (e.g. NVIDIA Driver 517.00):
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
```
Verify GPU access:
```powershell
python -c "import torch; print(torch.cuda.is_available())"
```

### 2. Start Backend Server (Single Worker Required)

> **Important:** Run with a **single worker** (`--workers 1`, the default) because the VAE model and in-memory job queue live in-process. Never pass `--workers > 1`.

```powershell
cd backend
uvicorn server:app --host 0.0.0.0 --port 8000
```
- **Health Check**: `http://localhost:8000/health`
- **Swagger Docs**: `http://localhost:8000/docs`
- **Optional Env Knobs**:
  - `AEGIS_STUB=1` — run with lightweight stub encoder (no GPU / VAE download)
  - `AEGIS_ITERS=60` — max PGD iterations (default `60`)
  - `AEGIS_BUDGET_S=90` — wall-clock time budget in seconds (default `90`)
  - `AEGIS_OUT=aegis_out` — temporary PNG output directory (auto-cleaned after 30 minutes)

### 3. Start Frontend Web & Phone App (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```
- Open `http://localhost:3000` on desktop, or `http://<your-laptop-LAN-ip>:3000` from a phone on the same Wi-Fi.
- When accessed via a LAN IP on port `3000`, the frontend automatically targets `http://<your-laptop-LAN-ip>:8000`. You can also set or test any backend URL using the **API** button in the top-right header.

---

## Verification Commands

```powershell
cd backend

# 1. API contract tests (stub mode, no GPU required)
$env:AEGIS_STUB="1"; python test_server.py

# 2. Engine unit & failure-injection tests
python test_shield.py

# 3. Real GPU single-image check (first run downloads stabilityai/sd-vae-ft-mse ~300 MB)
python run_one.py tests/samples/real_photo.jpg

# 4. Detect module tests
cd ..
python -m pytest backend/tests/test_detect.py -v
```

---

## Deploying to GitHub Pages

1. Push to `main`. `.github/workflows/deploy-pages.yml` builds `frontend/` (`npm run build` with `base: './'`) and deploys `frontend/dist` to GitHub Pages.
2. Host `backend/` separately on a GPU/CPU machine and configure `VITE_API_BASE_URL` (GitHub Actions variable) or set the backend URL in the app's **API** modal.
