import numpy as np
from PIL import Image
import torch
from torchvision import transforms
from app.services.immunization.immunizer import get_immunizer
from app.services.immunization.preprocess import unpad_and_restore

def calculate_ssim(original: Image.Image, perturbed: Image.Image) -> float:
    """
    Computes Structural Similarity Index (SSIM) between original and perturbed images.
    Returns float score in range [0.0, 1.0].
    """
    if original.size != perturbed.size:
        perturbed = perturbed.resize(original.size)
        
    orig_np = np.array(original.convert("RGB"), dtype=np.float32)
    pert_np = np.array(perturbed.convert("RGB"), dtype=np.float32)
    
    try:
        from skimage.metrics import structural_similarity as ssim
        score, _ = ssim(orig_np, pert_np, full=True, channel_axis=2, data_range=255.0)
        return round(float(np.clip(score, 0.0, 1.0)), 4)
    except Exception:
        # Fallback SSIM calculation if skimage fails
        c1 = (0.01 * 255.0) ** 2
        c2 = (0.03 * 255.0) ** 2

        mu_x = float(np.mean(orig_np))
        mu_y = float(np.mean(pert_np))

        sigma_x_sq = float(np.var(orig_np))
        sigma_y_sq = float(np.var(pert_np))
        sigma_xy = float(np.mean((orig_np - mu_x) * (pert_np - mu_y)))

        num = (2 * mu_x * mu_y + c1) * (2 * sigma_xy + c2)
        den = (mu_x**2 + mu_y**2 + c1) * (sigma_x_sq + sigma_y_sq + c2)
        ssim_val = num / den
        return round(float(np.clip(ssim_val, 0.0, 1.0)), 4)


def apply_with_quality_guardrail(
    padded_tensor: torch.Tensor,
    mask_tensor: torch.Tensor,
    crop_box: tuple[int, int, int, int],
    target_size: tuple[int, int],
    original_pil: Image.Image,
    min_ssim_threshold: float = 0.95,
    max_retries: int = 2
) -> tuple[Image.Image, float, int, str]:
    """
    Applies immunization with SSIM quality guardrail check.
    If SSIM < min_ssim_threshold, retries up to max_retries times scaling down perturbation strength.
    
    Returns: (final_perturbed_pil, final_ssim_score, retries_taken, immunizer_name)
    """
    immunizer = get_immunizer()
    to_pil = transforms.ToPILImage()
    
    scale = 1.0
    retries = 0
    best_pil = None
    best_ssim = 0.0

    while retries <= max_retries:
        # Apply perturbation
        perturbed_tensor = immunizer.immunize(padded_tensor, mask_tensor, scale=scale)
        
        # Convert tensor to PIL, unpad, and resize back to original size
        padded_pil = to_pil(perturbed_tensor.squeeze(0))
        restored_pil = unpad_and_restore(padded_pil, crop_box, target_size)
        
        # Compute SSIM against original image
        current_ssim = calculate_ssim(original_pil, restored_pil)

        if current_ssim > best_ssim:
            best_ssim = current_ssim
            best_pil = restored_pil

        # Check if quality threshold is satisfied
        if current_ssim >= min_ssim_threshold or retries == max_retries:
            return best_pil, best_ssim, retries, immunizer.name
        
        # Scale down perturbation strength for retry
        scale *= 0.5
        retries += 1

    return best_pil, best_ssim, retries, immunizer.name
