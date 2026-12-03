from PIL import Image

def pad_to_512(image: Image.Image) -> tuple[Image.Image, tuple[int, int, int, int]]:
    """
    Resizes image to fit within a 512x512 square while preserving aspect ratio.
    Adds black padding as needed.
    Returns a tuple of (padded_image, crop_box) where crop_box is (left, top, right, bottom).
    """
    if image.mode != "RGB":
        image = image.convert("RGB")
        
    orig_w, orig_h = image.size
    
    # Calculate scale factor to fit inside 512x512
    scale = min(512.0 / orig_w, 512.0 / orig_h)
    new_w = int(orig_w * scale)
    new_h = int(orig_h * scale)

    # Resize image preserving aspect ratio
    resized = image.resize((new_w, new_h), Image.Resampling.BILINEAR)

    # Create 512x512 black canvas
    padded = Image.new("RGB", (512, 512), (0, 0, 0))
    
    # Calculate offsets to center image
    left = (512 - new_w) // 2
    top = (512 - new_h) // 2
    right = left + new_w
    bottom = top + new_h

    padded.paste(resized, (left, top))
    crop_box = (left, top, right, bottom)
    
    return padded, crop_box


def unpad_and_restore(
    padded_image: Image.Image,
    crop_box: tuple[int, int, int, int],
    target_size: tuple[int, int]
) -> Image.Image:
    """
    Crops off padding using crop_box (left, top, right, bottom) and resizes
    the image back to target_size (original_width, original_height).
    """
    cropped = padded_image.crop(crop_box)
    restored = cropped.resize(target_size, Image.Resampling.BILINEAR)
    return restored
