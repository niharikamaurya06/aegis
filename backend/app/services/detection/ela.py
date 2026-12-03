import io
from PIL import Image, ImageChops, ImageEnhance

from app.core.config import ELA_JPEG_QUALITY


def run_ela(image: Image.Image, quality: int = ELA_JPEG_QUALITY) -> Image.Image:
    """
    Generate an Error Level Analysis (ELA) heatmap image.

    1. Convert the image to RGB.
    2. Re-save it in memory as JPEG at fixed quality 90.
    3. Compute the per-pixel absolute difference against the original.
    4. Scale brightness using the maximum pixel difference so subtle anomalies are visible.
    """
    rgb_image = image.convert("RGB")

    # Re-save as JPEG at fixed quality 90 in memory
    jpeg_buffer = io.BytesIO()
    rgb_image.save(jpeg_buffer, format="JPEG", quality=quality)
    jpeg_buffer.seek(0)
    recompressed = Image.open(jpeg_buffer).convert("RGB")

    # Compute per-pixel absolute difference
    diff = ImageChops.difference(rgb_image, recompressed)

    # Scale brightness based on the maximum channel difference
    extrema = diff.getextrema()
    max_diff = max(high for _, high in extrema)
    if max_diff == 0:
        max_diff = 1  # Avoid divide-by-zero on uniform images

    scale = 255.0 / max_diff
    heatmap = ImageEnhance.Brightness(diff).enhance(scale)
    return heatmap


def generate_ela_png(image: Image.Image, quality: int = ELA_JPEG_QUALITY) -> bytes:
    """Return the ELA heatmap encoded as PNG bytes."""
    heatmap = run_ela(image, quality=quality)
    png_buffer = io.BytesIO()
    heatmap.save(png_buffer, format="PNG")
    return png_buffer.getvalue()
