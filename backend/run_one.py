"""Usage:  python run_one.py yourphoto.jpg      -> prints diagnostics, saves immunized.png"""
import sys, time
try:
    import torch, diffusers, PIL
except ImportError as e:
    sys.exit(f"MISSING PACKAGE: {e}\nRun:  pip install diffusers transformers accelerate pillow numpy")
from PIL import Image
from jnd_sr_shield import JNDSRShield, ShieldConfig, load_sd_vae

if not torch.cuda.is_available():
    print("WARNING: PyTorch cannot see your GPU (CPU-only build). Run:\n"
          "  pip uninstall -y torch torchvision\n  pip install torch torchvision --index-url https://download.pytorch.org/whl/cu124\n"
          "Continuing on CPU (will be slow and likely 'weak')...")
dev = "cuda" if torch.cuda.is_available() else "cpu"
print("device:", dev, torch.cuda.get_device_name(0) if dev == "cuda" else "")
path = sys.argv[1] if len(sys.argv) > 1 else "test.jpg"
try: img = Image.open(path)
except Exception as e: sys.exit(f"Cannot open '{path}': {e}\nPut a photo in this folder and run: python run_one.py yourphoto.jpg")
shield = JNDSRShield(load_sd_vae(dev), dev, ShieldConfig(max_iters=60, time_budget_s=90))
t = time.time(); res = shield.immunize(img, on_progress=lambda i, n: print(f"\riter {i}/{n}", end=""))
print(f"\nstatus={res.status} protected={res.protected} reason={res.reason!r}\nmetrics={res.metrics}\ntotal {time.time()-t:.1f}s")
if res.image is not None: res.image.save("immunized.png"); print("saved immunized.png")
