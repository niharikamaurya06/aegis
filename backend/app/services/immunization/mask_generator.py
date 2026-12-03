from abc import ABC, abstractmethod
import numpy as np
from PIL import Image

class MaskGenerator(ABC):
    """Abstract interface for generating protection masks."""

    @abstractmethod
    def generate_mask(self, image: Image.Image) -> tuple[np.ndarray, str]:
        """
        Generates a 2D float numpy mask of shape (H, W) with values in [0.0, 1.0].
        Returns (mask_array, actual_mode_used).
        """
        pass


class FullFrameMaskGenerator(MaskGenerator):
    """Generates a full-frame mask covering the entire image with ones."""

    def generate_mask(self, image: Image.Image) -> tuple[np.ndarray, str]:
        w, h = image.size
        mask = np.ones((h, w), dtype=np.float32)
        return mask, "full-frame"


class AutoPersonMaskGenerator(MaskGenerator):
    """
    Generates a person-focused mask using MediaPipe Selfie Segmentation.
    Falls back to full-frame if MediaPipe is unavailable, fails, or mask area is too small.
    """

    def __init__(self, min_area_threshold: float = 0.03):
        self.min_area_threshold = min_area_threshold

    def generate_mask(self, image: Image.Image) -> tuple[np.ndarray, str]:
        if image.mode != "RGB":
            image = image.convert("RGB")

        w, h = image.size
        img_np = np.array(image)

        try:
            import mediapipe as mp
            mp_selfie_segmentation = mp.solutions.selfie_segmentation
            
            with mp_selfie_segmentation.SelfieSegmentation(model_selection=0) as selfie_segmentation:
                results = selfie_segmentation.process(img_np)
                
                if results.segmentation_mask is not None:
                    mask = results.segmentation_mask.astype(np.float32)
                    
                    # Threshold mask to clean binary/soft mask
                    mask_binary = np.where(mask > 0.4, 1.0, 0.0).astype(np.float32)
                    coverage = float(np.sum(mask_binary)) / float(h * w)

                    # Verify mask area is sufficient (at least min_area_threshold of total pixels)
                    if coverage >= self.min_area_threshold:
                        return mask_binary, "auto-person"

        except Exception as e:
            # MediaPipe not available or execution failed
            print(f"[AEGIS Mask] MediaPipe segmentation fallback to full-frame: {e}")

        # Fallback to full-frame mask
        fallback_mask = np.ones((h, w), dtype=np.float32)
        return fallback_mask, "full-frame"


def get_mask_generator(mode: str = "full-frame") -> MaskGenerator:
    """Factory function to retrieve the requested MaskGenerator strategy."""
    if mode == "auto-person":
        return AutoPersonMaskGenerator()
    return FullFrameMaskGenerator()
