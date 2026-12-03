from PIL import Image
import numpy as np
import torch
from torchvision import transforms

from app.services.immunization.preprocess import pad_to_512
from app.services.immunization.mask_generator import get_mask_generator
from app.services.immunization.quality import apply_with_quality_guardrail

def immunize(
    image: Image.Image,
    mask_mode: str = "full-frame"
) -> tuple[Image.Image, float, str, str]:
    """
    Modular immunization pipeline interface.
    
    Flow:
    1. Preprocessing (FR-A1): Pad image to 512x512 preserving aspect ratio.
    2. Mask Generation (FR-A2): Generate full-frame or auto-person mask.
    3. Immunization & Quality Guardrail (FR-A3, FR-A4): Apply perturbation, check SSIM, retry if needed.
    4. Unpadding & Restore (FR-A1): Crop padding off and resize back to original size.
    
    Returns:
        (perturbed_image, final_ssim_score, actual_mask_mode, immunizer_name)
    """
    if image.mode != "RGB":
        image = image.convert("RGB")
        
    orig_w, orig_h = image.size

    # Step 1: Preprocess to 512x512 with aspect ratio padding
    padded_pil, crop_box = pad_to_512(image)
    
    # Step 2: Generate Protection Mask (512x512)
    mask_gen = get_mask_generator(mask_mode)
    mask_array, actual_mask_mode = mask_gen.generate_mask(padded_pil)

    # Convert PIL & Mask to PyTorch Tensors [1, C, H, W]
    to_tensor = transforms.ToTensor()
    padded_tensor = to_tensor(padded_pil).unsqueeze(0)  # [1, 3, 512, 512]
    
    # Mask Tensor shape: [1, 1, 512, 512]
    mask_tensor = torch.from_numpy(mask_array).unsqueeze(0).unsqueeze(0).float()

    # Step 3 & 4: Run Immunizer with Quality Guardrail (SSIM retry loop)
    final_pil, final_ssim, retries, immunizer_name = apply_with_quality_guardrail(
        padded_tensor=padded_tensor,
        mask_tensor=mask_tensor,
        crop_box=crop_box,
        target_size=(orig_w, orig_h),
        original_pil=image,
        min_ssim_threshold=0.95,
        max_retries=2
    )

    return final_pil, final_ssim, actual_mask_mode, immunizer_name
