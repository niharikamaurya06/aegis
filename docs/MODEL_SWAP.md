# AEGIS — Model Swap & Contract Documentation

This document specifies the modular architecture contracts for AEGIS ML components (`classify` and `immunize`). Each model implementation is strictly isolated behind a single clean interface function so that underlying ML checkpoints or architectures can be swapped without modifying FastAPI routes or frontend API contracts.

---

## 1. Classifier Model Swap Contract

### Interface Function Signature
Location: [`backend/app/services/detection/classifier.py`](file:///d:/Niharika%20Maurya-D/COLLEGE/aegis/aegis1/backend/app/services/detection/classifier.py)

```python
def classify(image: PIL.Image.Image) -> dict:
    """
    Input: PIL Image in RGB mode.
    Output: Dictionary with keys:
        - "cnn_score": float between 0.0 and 1.0 (raw fake probability)
        - "cnn_confidence_band": str ("Low likelihood of AI editing", 
                                     "Moderate likelihood of AI editing", 
                                     "High likelihood of AI editing")
    """
```

### Current Implementation
- **Model**: `prithivMLmods/open-deepfake-detection` loaded via HuggingFace `transformers` (`SiglipForImageClassification` & `AutoImageProcessor`).
- **Inference**: Runs directly on CPU/GPU without fine-tuning or training steps.
- **Fallback**: Includes statistical feature entropy heuristic fallback if model downloading or network access is unavailable.

### Step-by-Step Instructions to Swap Classifier Model
To swap to a different classifier checkpoint (e.g., `dima806/deepfake_vs_real_image_detection` or a custom PyTorch `.pth` checkpoint):

1. Open [`backend/app/services/detection/classifier.py`](file:///d:/Niharika%20Maurya-D/COLLEGE/aegis/aegis1/backend/app/services/detection/classifier.py).
2. Update `MODEL_ID` or modify `_load_model()` to instantiate your new model architecture.
3. Update the logits extraction inside `classify()` so `score` reflects the fake/synthetic class probability.
4. Do **not** alter the signature `def classify(image: PIL.Image.Image) -> dict`.

---

## 2. Immunizer Model Swap Contract

### Interface Function Signature
Location: [`backend/app/services/immunization/perturb.py`](file:///d:/Niharika%20Maurya-D/COLLEGE/aegis/aegis1/backend/app/services/immunization/perturb.py)

```python
def immunize(image: PIL.Image.Image, mask: PIL.Image.Image = None) -> tuple[PIL.Image.Image, float]:
    """
    Input:
        - image: PIL Image in RGB mode.
        - mask: Optional mask PIL Image (default None for full-frame).
    Output:
        - Tuple of (perturbed_image: PIL.Image.Image, ssim_score: float)
    """
```

### Current Implementation & CPU Surrogate Note
> [!NOTE]
> **Surrogate Perturbation Method**: The current implementation utilizes a lightweight perceptual-feature adversarial perturbation (PGD optimizing L2 distance between feature maps of a frozen `torchvision.models.resnet18` under an L-infinity bound). This is optimized to run in **low single-digit seconds on CPU-only hardware** for live demonstration.

### Upgrading to Full Diffusion Inpainting / DiffVax (GPU)
To upgrade from this CPU surrogate method to a full diffusion-editing-disruption approach (such as PGD backpropagating through a real `runwayml/stable-diffusion-inpainting` pipeline or a fine-tuned DiffVax neural network):

1. Allocate a GPU environment (e.g. CUDA device on Kaggle / Google Colab / T4 GPU server).
2. Open [`backend/app/services/immunization/perturb.py`](file:///d:/Niharika%20Maurya-D/COLLEGE/aegis/aegis1/backend/app/services/immunization/perturb.py).
3. Replace the `_run_pgd()` body with your GPU-accelerated diffusion pipeline or DiffVax model inference.
4. Compute the SSIM quality score using `calculate_ssim(original, perturbed)` from `quality.py`.
5. Keep the exact function signature `def immunize(image: PIL.Image.Image, mask: PIL.Image.Image = None) -> tuple[PIL.Image.Image, float]`. No changes to API routes or frontend code are needed.
