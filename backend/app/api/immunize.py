import os
import uuid
import io
import time
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from sqlalchemy.orm import Session
from PIL import Image

from app.core.db import get_db
from app.core.config import STORAGE_DIR
from app.models.job import ImmunizationJob
from app.schemas.schemas import ImmunizeResponse
from app.services.immunization.perturb import immunize

router = APIRouter()

ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp", "image/jpg"}
MAX_FILE_SIZE = 15 * 1024 * 1024  # 15MB

@router.post("", response_model=ImmunizeResponse)
@router.post("/", response_model=ImmunizeResponse)
async def immunize_endpoint(
    file: UploadFile = File(...),
    mask_mode: str = Form("full-frame"),
    db: Session = Depends(get_db)
):
    """
    POST /immunize endpoint for lightweight perceptual adversarial protection with SSIM guardrail.
    """
    if file.content_type and file.content_type.lower() not in ALLOWED_MIME_TYPES:
        ext = os.path.splitext(file.filename)[1].lower()
        if ext not in [".jpg", ".jpeg", ".png", ".webp"]:
            raise HTTPException(status_code=400, detail="Invalid image format. Supported formats: JPG, PNG, WEBP.")

    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File size exceeds maximum 15MB limit.")

    try:
        image = Image.open(io.BytesIO(contents))
        image.verify()
        image = Image.open(io.BytesIO(contents))
    except Exception:
        raise HTTPException(status_code=400, detail="Corrupted or invalid image file.")

    start_time = time.time()

    # 1. Save original image
    file_id = str(uuid.uuid4())[:8]
    ext = os.path.splitext(file.filename)[1].lower() or ".jpg"
    orig_filename = f"immunize_orig_{file_id}{ext}"
    orig_path = os.path.join(STORAGE_DIR, orig_filename)
    image.save(orig_path)

    # 2. Run Immunization Interface
    immunized_image, ssim_score = immunize(image)

    # 3. Save Immunized output image
    immunized_filename = f"immunized_{file_id}.png"
    immunized_path = os.path.join(STORAGE_DIR, immunized_filename)
    immunized_image.save(immunized_path, "PNG")

    elapsed_ms = int((time.time() - start_time) * 1000)

    # 4. Save to Database
    job = ImmunizationJob(
        original_image_ref=f"/storage/{orig_filename}",
        immunized_image_ref=f"/storage/{immunized_filename}",
        ssim_score=ssim_score
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    label = "Protection strength: Moderate (Lightweight Perceptual Protection) — protection may be reduced by screenshots or heavy re-encoding."

    return ImmunizeResponse(
        immunized_image_url=f"/storage/{immunized_filename}",
        quality_score=ssim_score,
        protection_strength_label=label,
        processing_time_ms=elapsed_ms
    )
