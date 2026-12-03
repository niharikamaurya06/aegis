import os

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACKEND_DIR = os.path.dirname(BASE_DIR)
STORAGE_DIR = os.path.join(BASE_DIR, "storage")
os.makedirs(STORAGE_DIR, exist_ok=True)

DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{os.path.join(BASE_DIR, 'aegis.db')}")

ROBUSTNESS_CONFIG_PATH = os.path.join(BASE_DIR, "core", "robustness_config.json")

def _resolve_diffvax_weights_path() -> str:
    env_path = os.getenv("DIFFVAX_WEIGHTS_PATH")
    if env_path:
        return env_path
    candidates = [
        os.path.join(BACKEND_DIR, "models", "immunize", "diffvax_trained.pth"),
        os.path.join(BACKEND_DIR, "checkpoints", "diffvax_trained.pth"),
        os.path.join(BASE_DIR, "checkpoints", "diffvax_trained.pth"),
    ]
    for candidate in candidates:
        if os.path.exists(candidate):
            return candidate
    return candidates[0]

DIFFVAX_WEIGHTS_PATH = _resolve_diffvax_weights_path()

# Module B (Detect) — EfficientNet-B0 classifier & ELA settings
DETECT_MODEL_PATH = os.getenv(
    "DETECT_MODEL_PATH",
    os.path.join(BACKEND_DIR, "models", "detect", "efficientnet_b0_best.pth"),
)
DETECT_FAKE_CLASS_INDEX = 1  # Training label_map: {"REAL": 0, "FAKE": 1}
DETECT_IMAGE_SIZE = (224, 224)
DETECT_NORM_MEAN = [0.485, 0.456, 0.406]
DETECT_NORM_STD = [0.229, 0.224, 0.225]

# Confidence banding thresholds (FR-B5):
#   score < 0.35          -> Low
#   0.35 <= score <= 0.65 -> Moderate
#   score > 0.65          -> High
DETECT_LOW_THRESHOLD = 0.35
DETECT_HIGH_THRESHOLD = 0.65

ELA_JPEG_QUALITY = 90
DETECT_MAX_FILE_SIZE = 15 * 1024 * 1024  # 15MB


