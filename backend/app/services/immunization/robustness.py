import json
import os
import logging
from app.core.config import ROBUSTNESS_CONFIG_PATH

logger = logging.getLogger(__name__)

# Default fallback config if file read fails
DEFAULT_ROBUSTNESS_CONFIG = {
    "_comment": "PLACEHOLDER CONFIG: Default fallback values (to be replaced with measured data)",
    "ssim_thresholds": [
        {
            "min_ssim": 0.95,
            "max_ssim": 1.00,
            "strength_level": "High",
            "label": "Protection strength: High — reduces likelihood of AI editing. May be reduced by heavy compression or screenshots."
        },
        {
            "min_ssim": 0.85,
            "max_ssim": 0.95,
            "strength_level": "Moderate",
            "label": "Protection strength: Moderate — raises difficulty of AI editing. Performance may decrease after social media re-encoding."
        },
        {
            "min_ssim": 0.00,
            "max_ssim": 0.85,
            "strength_level": "Low",
            "label": "Protection strength: Low — minor disruption effect. Visual quality trade-off active."
        }
    ]
}

def load_robustness_config() -> dict:
    """Reads robustness threshold mappings from robustness_config.json."""
    if os.path.exists(ROBUSTNESS_CONFIG_PATH):
        try:
            with open(ROBUSTNESS_CONFIG_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:
            logger.warning(f"Failed to read robustness_config.json: {e}")
    return DEFAULT_ROBUSTNESS_CONFIG


def get_robustness_label(ssim_score: float) -> str:
    """
    Maps an SSIM quality score to a plain-language robustness label.
    Uses configurable thresholds from robustness_config.json.
    """
    config = load_robustness_config()
    thresholds = config.get("ssim_thresholds", [])

    for entry in thresholds:
        min_s = entry.get("min_ssim", 0.0)
        max_s = entry.get("max_ssim", 1.0)
        if min_s <= ssim_score <= max_s:
            return entry.get("label")

    # Default fallback label if no bracket matches
    return "Protection strength: Moderate — raises difficulty of AI editing. May be reduced by screenshots or heavy compression."
