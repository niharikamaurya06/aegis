import os
import logging
from abc import ABC, abstractmethod
import torch
import torch.nn as nn
from app.core.config import DIFFVAX_WEIGHTS_PATH

logger = logging.getLogger(__name__)

class Immunizer(ABC):
    """Abstract interface for image immunizers."""

    @property
    @abstractmethod
    def name(self) -> str:
        """Returns the identifier name of the immunizer ('diffvax' | 'placeholder')."""
        pass

    @abstractmethod
    def immunize(
        self,
        image_tensor: torch.Tensor,
        mask_tensor: torch.Tensor,
        scale: float = 1.0
    ) -> torch.Tensor:
        """
        Applies protection perturbation to image tensor [1, 3, H, W] restricted by mask [1, 1, H, W].
        Returns perturbed image tensor clamped strictly to [0.0, 1.0].
        """
        pass


class PlaceholderImmunizer(Immunizer):
    """
    PLACEHOLDER IMMUNIZER: Low-amplitude bounded perceptual noise generator.
    Used for CPU demonstration when DiffVax pretrained weights are unavailable.
    
    WARNING: This is a placeholder demonstration model and DOES NOT provide real security.
    """

    @property
    def name(self) -> str:
        return "placeholder"

    def immunize(
        self,
        image_tensor: torch.Tensor,
        mask_tensor: torch.Tensor,
        scale: float = 1.0
    ) -> torch.Tensor:
        # Generate low-amplitude high-frequency perturbation bounded by epsilon (e.g., 8/255)
        epsilon = (8.0 / 255.0) * scale
        
        # Reproducible deterministic high-frequency pattern derived from tensor values
        with torch.no_grad():
            noise = torch.sin(image_tensor * 100.0) * epsilon
            # Apply mask so perturbation is restricted to selected region
            perturbed = image_tensor + (noise * mask_tensor)
            # Clamp output strictly to valid image range [0.0, 1.0]
            return torch.clamp(perturbed, 0.0, 1.0)


class DiffVaxImmunizer(Immunizer):
    """
    DiffVax Immunizer implementation using pretrained Nested UNet model.
    Loads checkpoint from weights_path on startup.
    """

    def __init__(self, weights_path: str):
        self.weights_path = weights_path
        self.model = None
        self._load_model()

    def _load_model(self):
        if not os.path.exists(self.weights_path):
            raise FileNotFoundError(f"DiffVax weights not found at: {self.weights_path}")
        
        # Load torch model weights onto CPU
        logger.info(f"Loading DiffVax pretrained weights from {self.weights_path}")
        self.model = torch.load(self.weights_path, map_location="cpu")
        if hasattr(self.model, "eval"):
            self.model.eval()

    @property
    def name(self) -> str:
        return "diffvax"

    def immunize(
        self,
        image_tensor: torch.Tensor,
        mask_tensor: torch.Tensor,
        scale: float = 1.0
    ) -> torch.Tensor:
        with torch.no_grad():
            if self.model is not None:
                delta = self.model(image_tensor) * scale
                perturbed = image_tensor + (delta * mask_tensor)
                return torch.clamp(perturbed, 0.0, 1.0)
            else:
                raise RuntimeError("DiffVax model is not loaded.")


# Singleton global model instance, loaded ONCE at app startup
_IMMUNIZER_INSTANCE: Immunizer = None

def init_immunizer() -> Immunizer:
    """Initializes the immunizer model once at startup."""
    global _IMMUNIZER_INSTANCE
    if _IMMUNIZER_INSTANCE is not None:
        return _IMMUNIZER_INSTANCE

    if os.path.exists(DIFFVAX_WEIGHTS_PATH):
        try:
            _IMMUNIZER_INSTANCE = DiffVaxImmunizer(DIFFVAX_WEIGHTS_PATH)
            logger.info("[AEGIS Immunize] Successfully loaded DiffVax model.")
            return _IMMUNIZER_INSTANCE
        except Exception as e:
            logger.warning(f"[AEGIS Immunize] Failed loading DiffVax weights: {e}. Falling back to PlaceholderImmunizer.")

    logger.info("[AEGIS Immunize] Using PlaceholderImmunizer (low-amplitude CPU demonstration).")
    _IMMUNIZER_INSTANCE = PlaceholderImmunizer()
    return _IMMUNIZER_INSTANCE

def get_immunizer() -> Immunizer:
    """Gets the global loaded immunizer instance."""
    global _IMMUNIZER_INSTANCE
    if _IMMUNIZER_INSTANCE is None:
        return init_immunizer()
    return _IMMUNIZER_INSTANCE
