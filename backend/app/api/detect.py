import asyncio
import io
import os
import uuid
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from PIL import Image
from sqlalchemy.orm import Session

from app.core.config import DETECT_MAX_FILE_SIZE, STORAGE_DIR
from app.core.db import get_db
from app.models.job import DetectionJob
from app.schemas.schemas import DetectResponse
from app.services.detection.classifier import detector, get_confidence_band
from app.services.detection.ela import run_ela

router = APIRouter()

ALLOWED_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_PIL_FORMATS = {"JPEG", "PNG", "WEBP"}


@router.post("", response_model=DetectResponse)
@router.post("/", response_model=DetectResponse)
async def detect_image(
    file: UploadFile = File(...),
    retain_image: bool = Form(False),
    db: Session = Depends(get_db),
):
    """
    POST /detect endpoint — EfficientNet-B0 deepfake classifier + ELA heatmap.

    Validates JPEG/PNG/WEBP and max 15MB size, runs inference and ELA,
    and avoids retaining uploaded images unless the user explicitly opts in.
    """
    # 1. Validate MIME type and file extension
    ext = os.path.splitext(file.filename or "")[1].lower()
    content_type = (file.content_type or "").lower()
    if content_type in ALLOWED_MIME_TYPES:
        pass
    elif content_type in ("", "application/octet-stream") and ext in ALLOWED_EXTENSIONS:
        pass
    else:
        raise HTTPException(
            status_code=400,
            detail="Invalid file format. Supported formats: JPEG, PNG, WEBP.",
        )

    # 2. Read bytes and enforce 15MB size limit
    contents = await file.read()
    if len(contents) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(contents) > DETECT_MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="File size exceeds maximum 15MB limit.",
        )

    # 3. Verify the uploaded bytes decode as a valid JPEG/PNG/WEBP image
    try:
        image = Image.open(io.BytesIO(contents))
        image_format = (image.format or "").upper()
        image.verify()
        if image_format not in ALLOWED_PIL_FORMATS:
            raise HTTPException(
                status_code=400,
                detail="Invalid image format. Supported formats: JPEG, PNG, WEBP.",
            )
        image = Image.open(io.BytesIO(contents))  # Re-open after verify()
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=400, detail="Corrupted or invalid image file.")

    file_id = str(uuid.uuid4())[:8]

    # Retain uploaded image ONLY if the user explicitly opted in
    image_ref = "transient"
    if retain_image:
        save_ext = ext if ext in ALLOWED_EXTENSIONS else ".jpg"
        orig_filename = f"orig_{file_id}{save_ext}"
        orig_path = os.path.join(STORAGE_DIR, orig_filename)
        image.save(orig_path)
        image_ref = f"/storage/{orig_filename}"

    # 4. Run EfficientNet-B0 classification & ELA in worker threads
    loop = asyncio.get_running_loop()
    cnn_score = round(await loop.run_in_executor(None, detector.predict, image), 4)
    cnn_band = get_confidence_band(cnn_score)

    ela_image = await loop.run_in_executor(None, run_ela, image)
    heatmap_filename = f"ela_{file_id}.png"
    heatmap_path = os.path.join(STORAGE_DIR, heatmap_filename)
    ela_image.save(heatmap_path, "PNG")

    # 5. Store job metadata (image_ref is "transient" unless retain_image=True)
    job = DetectionJob(
        image_ref=image_ref,
        cnn_score=cnn_score,
        ela_heatmap_ref=f"/storage/{heatmap_filename}",
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    # 6. Plain-language explanation with mandatory model & ELA limitations
    explanation = (
        f"Classifier estimate: {cnn_band} ({round(cnn_score * 100)}% estimated likelihood of AI editing). "
        "The model is trained on a limited set of generators and may be unreliable on edits "
        "from tools not in its training data. "
        "Error Level Analysis (ELA) highlights JPEG compression differences; however, ELA is a heuristic "
        "and is unreliable on already recompressed images (e.g. social media). "
        "These signals are statistical indicators only and do not establish authenticity or manipulation with certainty."
    )

    return DetectResponse(
        cnn_score=cnn_score,
        cnn_confidence_band=cnn_band,
        ela_heatmap_url=f"/storage/{heatmap_filename}",
        explanation=explanation,
    )
