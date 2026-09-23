import io
import numpy as np
from PIL import Image, ImageChops


def run_ela(image: Image.Image, quality: int = 90, clip_percentile: float = 99.0) -> Image.Image:
    """
    Error Level Analysis (ELA) using percentile-based normalization instead of a
    flat scale multiplier. This is more robust to images that were already
    JPEG-compressed below `quality` before upload, which otherwise produces
    full-frame noise rather than a clean heatmap.

    Interface contract: run_ela(image: PIL.Image.Image) -> PIL.Image.Image
    """
    if image.mode != "RGB":
        image = image.convert("RGB")

    # Step 1: Recompress to memory at fixed quality
    buffer = io.BytesIO()
    image.save(buffer, "JPEG", quality=quality)
    buffer.seek(0)
    recompressed = Image.open(buffer).convert("RGB")

    # Step 2: Per-pixel difference, converted to grayscale intensity
    diff = ImageChops.difference(image, recompressed)
    diff_arr = np.asarray(diff, dtype=np.float32)
    gray_diff = diff_arr.mean(axis=2)  # collapse RGB into a single intensity map

    # Step 3: Percentile-based normalization, NOT a flat multiply.
    # Clip at a high percentile (default 99th) rather than the true max, so a
    # handful of extreme-diff pixels don't wash out or fail to distinguish from
    # widespread low-level noise. Then rescale that clipped range to 0-255.
    clip_val = np.percentile(gray_diff, clip_percentile)
    if clip_val < 1e-3:
        clip_val = 1.0  # avoid divide-by-zero on a near-perfect recompression
    normalized = np.clip(gray_diff / clip_val, 0, 1) * 255.0
    normalized = normalized.astype(np.uint8)

    # Step 4: Colorize (heatmap-style: black -> red -> yellow -> white) so it's
    # visually readable rather than flat grayscale.
    heatmap = np.zeros((*normalized.shape, 3), dtype=np.uint8)
    heatmap[..., 0] = normalized  # Red channel scales directly with intensity
    heatmap[..., 1] = np.clip(normalized.astype(np.int16) - 85, 0, 255).astype(np.uint8)  # Green kicks in at mid intensity
    heatmap[..., 2] = np.clip(normalized.astype(np.int16) - 170, 0, 255).astype(np.uint8)  # Blue only at high intensity

    return Image.fromarray(heatmap, mode="RGB")