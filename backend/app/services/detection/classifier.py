import torch
from PIL import Image
import numpy as np

# Global model cache
_processor = None
_model = None
MODEL_ID = "prithivMLmods/open-deepfake-detection"

# Confirmed directly from this checkpoint's own config.id2label (see console log): 0 = Fake, 1 = Real.
FAKE_INDEX = 0


def _load_model():
    global _processor, _model
    if _model is None:
        try:
            from transformers import AutoImageProcessor, SiglipForImageClassification
            _processor = AutoImageProcessor.from_pretrained(MODEL_ID)
            _model = SiglipForImageClassification.from_pretrained(MODEL_ID)
            _model.eval()
            print(f"[AEGIS Classifier] Loaded model_id={MODEL_ID!r} | config.id2label={getattr(_model.config, 'id2label', None)}")
        except Exception as e:
            print(f"[AEGIS Classifier] Warning: Could not load HF model '{MODEL_ID}': {e}. Using fallback heuristic.")
            _model = "FALLBACK"


def get_confidence_band(score: float) -> str:
    if score < 0.35:
        return "Low likelihood of AI editing"
    elif score <= 0.70:
        return "Moderate likelihood of AI editing"
    else:
        return "High likelihood of AI editing"


def classify(image: Image.Image) -> dict:
    """
    Classifies a PIL Image for AI manipulation using prithivMLmods/open-deepfake-detection.
    Interface contract: returns {"cnn_score": float, "cnn_confidence_band": str}
    """
    _load_model()

    if image.mode != "RGB":
        image = image.convert("RGB")

    score = 0.5

    if _model is not None and not isinstance(_model, str) and _processor is not None:
        try:
            inputs = _processor(images=image, return_tensors="pt")
            with torch.no_grad():
                outputs = _model(**inputs)
                logits = outputs.logits
                probs = torch.softmax(logits, dim=-1)

                # TEMPORARY DEBUG — safe to remove once you're confident, but harmless to leave in.
                print(f"[AEGIS Classifier DEBUG] raw_probs={probs.tolist()} | using fake_idx={FAKE_INDEX}")

                score = float(probs[0][FAKE_INDEX].item())

        except Exception as err:
            print(f"[AEGIS Classifier] Inference error: {err}. Falling back to heuristic.")
            score = _heuristic_score(image)
    else:
        score = _heuristic_score(image)

    score = max(0.0, min(1.0, float(score)))
    band = get_confidence_band(score)

    return {
        "cnn_score": round(score, 4),
        "cnn_confidence_band": band
    }


def _heuristic_score(image: Image.Image) -> float:
    """Fast CPU feature-based heuristic fallback if HF model is unavailable."""
    arr = np.array(image, dtype=np.float32)
    dx = np.diff(arr, axis=0)
    dy = np.diff(arr, axis=1)
    std_diff = float(np.std(dx) + np.std(dy))
    normalized = 1.0 / (1.0 + np.exp((std_diff - 40.0) / 10.0))
    return round(float(normalized), 4)