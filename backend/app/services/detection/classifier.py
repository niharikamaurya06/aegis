from typing import Optional
import torch
import torch.nn as nn
from PIL import Image
from torchvision import models, transforms

from app.core.config import (
    DETECT_FAKE_CLASS_INDEX,
    DETECT_HIGH_THRESHOLD,
    DETECT_IMAGE_SIZE,
    DETECT_LOW_THRESHOLD,
    DETECT_MODEL_PATH,
    DETECT_NORM_MEAN,
    DETECT_NORM_STD,
)


class Detector:
    """
    EfficientNet-B0 deepfake classifier (Module B).

    Loads the trained checkpoint once, runs in eval + inference_mode,
    and returns the probability (0.0 to 1.0) that an image is AI-generated/edited.
    """

    def __init__(
        self,
        model_path: str = DETECT_MODEL_PATH,
        fake_index: int = DETECT_FAKE_CLASS_INDEX,
    ) -> None:
        self.model_path = model_path
        self.fake_index = fake_index
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model: Optional[nn.Module] = None

        # Must match the validation/test transform used during training
        self.transform = transforms.Compose([
            transforms.Resize(DETECT_IMAGE_SIZE),
            transforms.ToTensor(),
            transforms.Normalize(mean=DETECT_NORM_MEAN, std=DETECT_NORM_STD),
        ])

    def load(self) -> None:
        """Load EfficientNet-B0 architecture and checkpoint weights once."""
        if self.model is not None:
            return

        # Build base EfficientNet-B0 with a 2-class head: REAL (0), FAKE (1)
        model = models.efficientnet_b0(weights=None)
        model.classifier[1] = nn.Linear(1280, 2)

        # Load only model_state_dict from the checkpoint dict (ignore optimizer state)
        checkpoint = torch.load(self.model_path, map_location="cpu", weights_only=True)
        model.load_state_dict(checkpoint["model_state_dict"])

        model.to(self.device)
        model.eval()
        self.model = model
        print(f"[AEGIS Detector] Loaded EfficientNet-B0 on {self.device} from {self.model_path}")

    def predict(self, pil_image: Image.Image) -> float:
        """Return fake probability (float between 0.0 and 1.0) for a PIL image."""
        if self.model is None:
            self.load()

        # Convert to RGB first (handles RGBA, grayscale, palette PNGs, etc.)
        rgb_image = pil_image.convert("RGB")
        input_tensor = self.transform(rgb_image).unsqueeze(0).to(self.device)

        with torch.inference_mode():
            logits = self.model(input_tensor)
            probabilities = torch.softmax(logits, dim=1)
            fake_probability = float(probabilities[0, self.fake_index].item())

        return max(0.0, min(1.0, fake_probability))


def get_confidence_band(score: float) -> str:
    """Map a probability score (0-1) to Low, Moderate, or High likelihood of AI editing."""
    if score < DETECT_LOW_THRESHOLD:
        return "Low likelihood of AI editing"
    if score <= DETECT_HIGH_THRESHOLD:
        return "Moderate likelihood of AI editing"
    return "High likelihood of AI editing"


# Single shared Detector instance loaded at FastAPI startup
detector = Detector()


def classify(image: Image.Image) -> dict:
    """Run detection and return score, confidence band, and predicted label."""
    score = detector.predict(image)
    band = get_confidence_band(score)
    label = "FAKE" if score >= 0.5 else "REAL"
    return {
        "cnn_score": round(score, 4),
        "cnn_confidence_band": band,
        "label": label,
    }
