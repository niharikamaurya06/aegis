"""
Async JND-SR-DCT-Shield Immunize router (merged from server.py).

Routes:
  POST /immunize          multipart: image (+ optional mask) -> {job_id}
  GET  /immunize/{job_id} -> {status, progress, ...result when done}
  GET  /files/{name}      -> immunized PNG
  GET  /health            -> {ok, device, queued}
"""
import io
import logging
import os
import queue
import sys
import threading
import time
import uuid
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from PIL import Image

# Ensure backend/ root is importable when running from repo root or tests
_BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if _BACKEND_DIR not in sys.path:
    sys.path.insert(0, _BACKEND_DIR)

from jnd_sr_shield import JNDSRShield, ShieldConfig, load_sd_vae

log = logging.getLogger("aegis")
OUT = Path(os.environ.get("AEGIS_OUT", "aegis_out"))
OUT.mkdir(exist_ok=True)
MAX_BYTES = 15 * 1024 * 1024
TTL_S = 30 * 60  # PRD privacy: don't keep images beyond the session
JOBS: dict = {}
Q: "queue.Queue" = queue.Queue(maxsize=8)
STATE = {"shield": None, "worker_started": False}

router = APIRouter()
root_router = APIRouter()


def _label(res):
    if res.status == "rejected":
        return "Not processed"
    if not res.protected:
        return "Not protected — image returned without effective protection"
    return "Reduces the likelihood of successful AI edits — may be reduced by screenshots or heavy compression"


def _cleanup():
    now = time.time()
    for f in OUT.glob("*.png"):
        if now - f.stat().st_mtime > TTL_S:
            f.unlink(missing_ok=True)
    for k in [k for k, j in JOBS.items() if now - j["created"] > TTL_S]:
        JOBS.pop(k, None)


def _worker():
    while True:
        job_id, img, mask = Q.get()
        job = JOBS.get(job_id)
        if job is None:
            continue
        job["status"] = "running"
        try:
            def prog(i, n):
                job["progress"] = round(i / max(1, n), 2)

            res = STATE["shield"].immunize(img, mask, on_progress=prog)
            job.update(
                status="done",
                progress=1.0,
                result_status=res.status,
                protected=res.protected,
                reason=res.reason,
                metrics=res.metrics,
                protection_strength_label=_label(res),
            )
            if res.image is not None:
                name = f"{job_id}.png"
                res.image.save(OUT / name)
                job["immunized_image_url"] = f"/files/{name}"
        except Exception as e:  # worker must never die
            log.exception("job failed")
            job.update(status="failed", reason=type(e).__name__)


def init_immunize_service():
    """Load the VAE (or stub) once at startup and launch the single GPU worker thread."""
    if STATE["shield"] is None:
        if os.environ.get("AEGIS_STUB"):
            import torch.nn as nn

            class Stub(nn.Module):
                def __init__(s):
                    super().__init__()
                    s.encoder = nn.Conv2d(3, 8, 8, 8, bias=False)
                    s.quant_conv = None

            vae, dev = Stub(), "cpu"
        else:
            import torch

            dev = "cuda" if torch.cuda.is_available() else "cpu"
            vae = load_sd_vae(dev)

        cfg = ShieldConfig(
            max_iters=int(os.environ.get("AEGIS_ITERS", 60)),
            time_budget_s=float(os.environ.get("AEGIS_BUDGET_S", 90)),
        )
        STATE["shield"] = JNDSRShield(vae, dev, cfg)
        log.warning("Aegis Immunize ready on %s", dev)

    if not STATE["worker_started"]:
        threading.Thread(target=_worker, daemon=True).start()
        STATE["worker_started"] = True


@root_router.get("/health")
def health():
    return {
        "ok": STATE["shield"] is not None,
        "device": str(STATE["shield"].device) if STATE["shield"] else None,
        "queued": Q.qsize(),
    }


@router.post("")
@router.post("/")
async def immunize(image: UploadFile = File(...), mask: UploadFile = File(None)):
    data = await image.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "Image larger than 15 MB")
    try:
        img = Image.open(io.BytesIO(data))
        img.load()
        if img.format not in ("JPEG", "PNG", "WEBP"):
            raise ValueError
    except Exception:
        raise HTTPException(415, "Upload a JPEG, PNG or WEBP image")

    m = None
    if mask is not None:
        try:
            m = Image.open(io.BytesIO(await mask.read())).convert("L")
        except Exception:
            raise HTTPException(415, "Mask must be an image")

    _cleanup()
    job_id = uuid.uuid4().hex
    JOBS[job_id] = {"status": "queued", "progress": 0.0, "created": time.time()}
    try:
        Q.put_nowait((job_id, img, m))
    except queue.Full:
        JOBS.pop(job_id, None)
        raise HTTPException(429, "Server busy, try again shortly")
    return {"job_id": job_id}


@router.get("/{job_id}")
def status(job_id: str):
    j = JOBS.get(job_id)
    if j is None:
        raise HTTPException(404, "Unknown or expired job")
    return {k: v for k, v in j.items() if k != "created"}


@root_router.get("/files/{name}")
def files(name: str):
    f = OUT / Path(name).name
    if not f.exists():
        raise HTTPException(404, "Expired or missing")
    return FileResponse(f, media_type="image/png")
