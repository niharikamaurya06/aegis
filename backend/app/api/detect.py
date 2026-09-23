import os
import uuid
import io
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from sqlalchemy.orm import Session
from PIL import Image

from app.core.db import get_db
from app.core.config import STORAGE_DIR
from app.models.job import DetectionJob
from app.schemas.schemas import DetectResponse
from app.services.detection.classifier import classify
from app.services.detection.ela import run_ela

router = APIRouter()

ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp", "image/jpg"}
MAX_FILE_SIZE = 15 * 1024 * 1024  # 15MB

@router.post("", response_model=DetectResponse)
@router.post("/", response_model=DetectResponse)
async def detect_image(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """
    POST /detect endpoint for deepfake detection using SigLIP classifier & ELA heatmap.
    """
    if file.content_type and file.content_type.lower() not in ALLOWED_MIME_TYPES:
        # Also check file extension fallback
        ext = os.path.splitext(file.filename)[1].lower()
        if ext not in [".jpg", ".jpeg", ".png", ".webp"]:
            raise HTTPException(status_code=400, detail="Invalid file format. Supported formats: JPG, PNG, WEBP.")

    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File size exceeds maximum 15MB limit.")

    try:
        image = Image.open(io.BytesIO(contents))
        image.verify()
        image = Image.open(io.BytesIO(contents))  # Re-open after verify
    except Exception:
        raise HTTPException(status_code=400, detail="Corrupted or invalid image file.")

    # 1. Save original image to storage
    file_id = str(uuid.uuid4())[:8]
    ext = os.path.splitext(file.filename)[1].lower() or ".jpg"
    orig_filename = f"orig_{file_id}{ext}"
    orig_path = os.path.join(STORAGE_DIR, orig_filename)
    image.save(orig_path)

    # 2. Run Classification Interface
    clf_result = classify(image)
    cnn_score = clf_result["cnn_score"]
    cnn_band = clf_result["cnn_confidence_band"]

    # 3. Run ELA Interface
    ela_image = run_ela(image)
    heatmap_filename = f"ela_{file_id}.png"
    heatmap_path = os.path.join(STORAGE_DIR, heatmap_filename)
    ela_image.save(heatmap_path, "PNG")

    # 4. Save to Database
    job = DetectionJob(
        image_ref=f"/storage/{orig_filename}",
        cnn_score=cnn_score,
        ela_heatmap_ref=f"/storage/{heatmap_filename}"
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    # 5. Formulate honest explanation string
    explanation = (
        f"Analysis indicates a {cnn_band.lower()} ({int(cnn_score * 100)}% raw score). "
        "Error Level Analysis (ELA) highlights compression frequency variance. "
        "Note: Detection models evaluate statistical features and may not generalize to generative editors absent from training data."
    )

    return DetectResponse(
        cnn_score=cnn_score,
        cnn_confidence_band=cnn_band,
        ela_heatmap_url=f"/storage/{heatmap_filename}",
        explanation=explanation
    )
