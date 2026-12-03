import os
import sys
import io
import pytest
import numpy as np
import torch
from PIL import Image

# Ensure backend root directory is in sys.path
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.main import app

from app.services.immunization.preprocess import pad_to_512, unpad_and_restore
from app.services.immunization.mask_generator import FullFrameMaskGenerator, AutoPersonMaskGenerator
from app.services.immunization.immunizer import PlaceholderImmunizer
from app.services.immunization.quality import calculate_ssim, apply_with_quality_guardrail
from fastapi.testclient import TestClient


client = TestClient(app)


def create_dummy_image_bytes(format="PNG", size=(300, 200), color=(128, 64, 32)):
    """Helper to generate in-memory image bytes for testing."""
    img = Image.new("RGB", size, color)
    buf = io.BytesIO()
    img.save(buf, format=format)
    buf.seek(0)
    return buf.getvalue()


def test_padding_unpadding_roundtrip():
    """Verify that padding to 512x512 and unpadding restores original dimensions."""
    orig_size = (640, 480)
    img = Image.new("RGB", orig_size, (200, 100, 50))
    
    padded, crop_box = pad_to_512(img)
    assert padded.size == (512, 512)
    
    restored = unpad_and_restore(padded, crop_box, orig_size)
    assert restored.size == orig_size


def test_full_frame_mask_shape():
    """Verify full-frame mask generator returns ones array matching image height and width."""
    img = Image.new("RGB", (512, 512), (255, 255, 255))
    mask_gen = FullFrameMaskGenerator()
    mask, mode = mask_gen.generate_mask(img)
    
    assert mode == "full-frame"
    assert mask.shape == (512, 512)
    assert np.all(mask == 1.0)


def test_output_tensor_clamped():
    """Verify immunizer output tensor values are strictly clamped in range [0.0, 1.0]."""
    immunizer = PlaceholderImmunizer()
    img_tensor = torch.rand((1, 3, 512, 512))
    mask_tensor = torch.ones((1, 1, 512, 512))
    
    perturbed = immunizer.immunize(img_tensor, mask_tensor, scale=2.0)
    
    assert torch.min(perturbed).item() >= 0.0
    assert torch.max(perturbed).item() <= 1.0


def test_ssim_guardrail_retry_trigger():
    """Verify SSIM quality guardrail retries scaling when SSIM is below threshold."""
    img = Image.new("RGB", (200, 200), (100, 150, 200))
    img_tensor = torch.rand((1, 3, 512, 512))
    mask_tensor = torch.ones((1, 1, 512, 512))
    crop_box = (0, 0, 512, 512)
    
    # Run quality guardrail with high min_ssim threshold (0.9999) to force retry
    res_pil, res_ssim, retries, immunizer_name = apply_with_quality_guardrail(
        padded_tensor=img_tensor,
        mask_tensor=mask_tensor,
        crop_box=crop_box,
        target_size=(200, 200),
        original_pil=img,
        min_ssim_threshold=0.9999,
        max_retries=2
    )
    
    assert res_pil.size == (200, 200)
    assert 0.0 <= res_ssim <= 1.0
    assert retries == 2  # Max retries reached


def test_api_upload_validation_bad_type():
    """Verify POST /immunize returns 400 for unsupported file types (e.g. text file)."""
    files = {"file": ("test.txt", b"Hello world text content", "text/plain")}
    response = client.post("/api/immunize", files=files)
    assert response.status_code == 400
    assert "Unsupported image format" in response.json()["detail"] or "Corrupted" in response.json()["detail"]


def test_api_upload_validation_corrupt_file():
    """Verify POST /immunize returns 400 for corrupt fake image bytes."""
    files = {"file": ("fake.png", b"\x89PNG\r\n\x1a\nFakeCorruptDataHeader", "image/png")}
    response = client.post("/api/immunize", files=files)
    assert response.status_code == 400
    assert "Corrupted or invalid image" in response.json()["detail"]


def test_api_upload_validation_oversize():
    """Verify POST /immunize returns 400 when file size exceeds 15MB limit."""
    oversize_bytes = b"0" * (15 * 1024 * 1024 + 10)
    files = {"file": ("large.jpg", oversize_bytes, "image/jpeg")}
    response = client.post("/api/immunize", files=files)
    assert response.status_code == 400
    assert "exceeds maximum limit" in response.json()["detail"]


def test_api_immunize_endpoint_success():
    """Verify POST /immunize succeeds and returns all documented JSON response fields."""
    img_bytes = create_dummy_image_bytes(format="JPEG", size=(256, 256))
    files = {"file": ("photo.jpg", img_bytes, "image/jpeg")}
    data = {"mask_mode": "full-frame"}
    
    response = client.post("/api/immunize", files=files, data=data)
    assert response.status_code == 200
    
    json_data = response.json()
    assert "immunized_image_url" in json_data
    assert "quality_score" in json_data
    assert "protection_strength_label" in json_data
    assert "processing_time_ms" in json_data
    assert "immunizer" in json_data
    assert "mask_mode_used" in json_data
    
    assert json_data["immunized_image_url"].startswith("/storage/")
    assert 0.0 <= json_data["quality_score"] <= 1.0
    assert json_data["processing_time_ms"] >= 0
    assert json_data["immunizer"] in ["diffvax", "placeholder"]
    assert json_data["mask_mode_used"] in ["full-frame", "auto-person"]
