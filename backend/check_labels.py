from transformers import AutoModelForImageClassification
from PIL import Image
import torch

m = AutoModelForImageClassification.from_pretrained("SadraCoding/SDXL-Deepfake-Detector")
print("id2label:", m.config.id2label)

# Change this path to point at ONE of your real test images
from transformers import AutoFeatureExtractor
p = AutoFeatureExtractor.from_pretrained("SadraCoding/SDXL-Deepfake-Detector")
img = Image.open(r"D:\Niharika Maurya-D\COLLEGE\aegis\deepfake\dataset\test\real\real_357.jpg").convert("RGB")
inputs = p(images=img, return_tensors="pt")
with torch.no_grad():
    probs = torch.softmax(m(**inputs).logits, dim=-1)
print("raw_probs:", probs.tolist())