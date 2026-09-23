import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image
import numpy as np
from app.services.immunization.quality import calculate_ssim

_feature_extractor = None

def _get_feature_extractor():
    global _feature_extractor
    if _feature_extractor is None:
        try:
            # Load frozen ResNet18 features up to layer2
            resnet = models.resnet18(weights=models.ResNet18_Weights.DEFAULT)
            modules = list(resnet.children())[:6]  # up to layer2
            _feature_extractor = nn.Sequential(*modules).eval()
            for p in _feature_extractor.parameters():
                p.requires_grad = False
        except Exception as e:
            print(f"[AEGIS Immunize] Warning: Could not load torchvision model: {e}. Using numpy fallback.")
            _feature_extractor = "FALLBACK"

def _run_pgd(img_tensor: torch.Tensor, epsilon: float = 8.0 / 255.0, steps: int = 12, step_size: float = 2.0 / 255.0) -> torch.Tensor:
    """
    Adversarial PGD attack maximizing L2 perceptual feature distance in ResNet feature space.
    Constrained by L-infinity norm bound `epsilon`.
    """
    _get_feature_extractor()
    
    if _feature_extractor == "FALLBACK" or _feature_extractor is None:
        # Fallback perturbation using high-frequency noise grid
        noise = torch.randn_like(img_tensor) * (epsilon * 0.5)
        return torch.clamp(img_tensor + noise, 0.0, 1.0)

    orig_features = _feature_extractor(img_tensor).detach()
    adv_tensor = img_tensor.clone().detach().requires_grad_(True)

    for _ in range(steps):
        features = _feature_extractor(adv_tensor)
        # Loss: Maximize L2 distance between feature activations
        loss = torch.norm(features - orig_features, p=2)
        loss.backward()

        if adv_tensor.grad is None:
            break

        # PGD update step in direction of gradient ascent
        grad_sign = adv_tensor.grad.data.sign()
        adv_tensor = adv_tensor.data + step_size * grad_sign

        # Project back into L-infinity epsilon ball & valid image range [0, 1]
        eta = torch.clamp(adv_tensor - img_tensor, min=-epsilon, max=epsilon)
        adv_tensor = torch.clamp(img_tensor + eta, min=0.0, max=1.0).detach().requires_grad_(True)

    return adv_tensor.detach()

def immunize(image: Image.Image, mask: Image.Image = None) -> tuple[Image.Image, float]:
    """
    Applies a lightweight perceptual-feature adversarial perturbation to an image.
    Interface contract: `immunize(image: PIL.Image.Image, mask: PIL.Image.Image = None) -> (PIL.Image.Image, float)`
    
    Includes SSIM quality guardrail check (quality.py); retries with smaller epsilon if SSIM < 0.85.
    """
    if image.mode != "RGB":
        image = image.convert("RGB")
        
    orig_w, orig_h = image.size
    
    # Standard PyTorch Image Transforms
    to_tensor = transforms.ToTensor()
    to_pil = transforms.ToPILImage()
    
    img_tensor = to_tensor(image).unsqueeze(0)  # Shape: [1, 3, H, W]

    # Attempt 1: Standard Epsilon (8/255)
    epsilon_1 = 8.0 / 255.0
    perturbed_tensor = _run_pgd(img_tensor, epsilon=epsilon_1, steps=12)
    perturbed_pil = to_pil(perturbed_tensor.squeeze(0)).resize((orig_w, orig_h))
    
    # Quality Guardrail Check (SSIM)
    ssim_score = calculate_ssim(image, perturbed_pil)

    # Retry once if SSIM falls below quality threshold (0.85)
    if ssim_score < 0.85:
        epsilon_2 = 4.0 / 255.0
        perturbed_tensor = _run_pgd(img_tensor, epsilon=epsilon_2, steps=10)
        perturbed_pil = to_pil(perturbed_tensor.squeeze(0)).resize((orig_w, orig_h))
        ssim_score = calculate_ssim(image, perturbed_pil)

    return perturbed_pil, ssim_score
