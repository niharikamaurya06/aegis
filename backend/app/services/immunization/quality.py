import numpy as np
from PIL import Image

def calculate_ssim(original: Image.Image, perturbed: Image.Image) -> float:
    """
    Computes Structural Similarity Index (SSIM) between original and perturbed images.
    Returns float score in range [0.0, 1.0].
    Includes numpy fallback if skimage is not installed in runtime environment.
    """
    if original.size != perturbed.size:
        perturbed = perturbed.resize(original.size)
        
    orig_np = np.array(original.convert("RGB"), dtype=np.float32)
    pert_np = np.array(perturbed.convert("RGB"), dtype=np.float32)
    
    try:
        from skimage.metrics import structural_similarity as ssim
        score, _ = ssim(orig_np, pert_np, full=True, channel_axis=2, data_range=255.0)
        return round(float(score), 4)
    except Exception:
        # Pure numpy SSIM calculation fallback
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
