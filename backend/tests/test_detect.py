import io
import os
import sys
from PIL import Image
from fastapi.testclient import TestClient

# Ensure backend directory is on sys.path so `app` imports resolve
BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.core.config import DETECT_HIGH_THRESHOLD, DETECT_LOW_THRESHOLD, STORAGE_DIR
from app.main import app
from app.services.detection.classifier import Detector, get_confidence_band
from app.services.detection.ela import generate_ela_png, run_ela

SAMPLES_DIR = os.path.join(os.path.dirname(__file__), "samples")

SAMPLE_IMAGES = [
    ("real", os.path.join(SAMPLES_DIR, "real_1.jpg")),
    ("real", os.path.join(SAMPLES_DIR, "real_2.jpg")),
    ("fake", os.path.join(SAMPLES_DIR, "fake_1.jpg")),
    ("fake", os.path.join(SAMPLES_DIR, "fake_2.jpg")),
]


def test_predict_sample_images():
    """Run Detector.predict() on 2 known real and 2 known fake sample images."""
    detector = Detector()
    detector.load()

    for expected_label, img_path in SAMPLE_IMAGES:
        assert os.path.exists(img_path), f"Missing sample image: {img_path}"
        with Image.open(img_path) as img:
            prob = detector.predict(img)

        print(f"[{expected_label.upper()}] {os.path.basename(img_path)} -> fake_probability={prob:.4f}")
        assert isinstance(prob, float), "predict() must return a Python float"
        assert 0.0 <= prob <= 1.0, f"Probability out of [0, 1] range: {prob}"


def test_confidence_banding():
    """Verify FR-B5 confidence banding thresholds from config."""
    assert get_confidence_band(0.0) == "Low likelihood of AI editing"
    assert get_confidence_band(DETECT_LOW_THRESHOLD - 0.01) == "Low likelihood of AI editing"
    assert get_confidence_band(DETECT_LOW_THRESHOLD) == "Moderate likelihood of AI editing"
    assert get_confidence_band(DETECT_HIGH_THRESHOLD) == "Moderate likelihood of AI editing"
    assert get_confidence_band(DETECT_HIGH_THRESHOLD + 0.01) == "High likelihood of AI editing"


def test_ela_heatmap():
    """Verify ELA produces a valid PNG heatmap matching input dimensions."""
    img = Image.new("RGB", (128, 96), (120, 160, 200))
    heatmap = run_ela(img)
    assert heatmap.size == (128, 96)
    assert heatmap.mode == "RGB"

    png_bytes = generate_ela_png(img)
    assert png_bytes.startswith(b"\x89PNG\r\n\x1a\n")


def test_detect_endpoint_validation_and_response():
    """Verify POST /api/detect validation, response fields, and non-retention."""
    with TestClient(app) as client:
        # 1. Reject unsupported file type
        bad_type = client.post(
            "/api/detect",
            files={"file": ("note.txt", b"not an image", "text/plain")},
        )
        assert bad_type.status_code == 400

        # 2. Reject corrupted image bytes
        bad_bytes = client.post(
            "/api/detect",
            files={"file": ("corrupt.png", b"\x89PNG\r\n\x1a\nbad", "image/png")},
        )
        assert bad_bytes.status_code == 400

        # 3. Reject >15MB file
        oversize = client.post(
            "/api/detect",
            files={"file": ("huge.jpg", b"0" * (15 * 1024 * 1024 + 1), "image/jpeg")},
        )
        assert oversize.status_code == 400

        # 4. Valid JPEG upload succeeds and does not retain uploaded original
        before_orig = {f for f in os.listdir(STORAGE_DIR) if f.startswith("orig_")}
        buf = io.BytesIO()
        Image.new("RGB", (120, 120), (80, 140, 200)).save(buf, format="JPEG")
        buf.seek(0)

        resp = client.post(
            "/api/detect",
            files={"file": ("sample.jpg", buf.getvalue(), "image/jpeg")},
        )
        assert resp.status_code == 200
        data = resp.json()

        assert 0.0 <= data["cnn_score"] <= 1.0
        assert data["cnn_confidence_band"] in {
            "Low likelihood of AI editing",
            "Moderate likelihood of AI editing",
            "High likelihood of AI editing",
        }
        assert data["ela_heatmap_url"].startswith("/storage/ela_")
        assert "limited set of generators" in data["explanation"]
        assert "heuristic" in data["explanation"]
        assert "definitive" not in data["explanation"].lower()

        after_orig = {f for f in os.listdir(STORAGE_DIR) if f.startswith("orig_")}
        assert after_orig == before_orig, "Uploaded image should not be retained by default"


if __name__ == "__main__":
    print("Running Module B (Detect) tests...")
    test_predict_sample_images()
    test_confidence_banding()
    test_ela_heatmap()
    test_detect_endpoint_validation_and_response()
    print("All detection tests passed!")
