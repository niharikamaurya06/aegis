import os
import sys
import time
from PIL import Image

# Add backend directory to sys.path so app imports resolve cleanly
current_dir = os.path.dirname(os.path.abspath(__file__))
backend_dir = os.path.abspath(os.path.join(current_dir, "..", "backend"))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.services.immunization.perturb import immunize
from app.services.immunization.robustness import get_robustness_label
from app.services.immunization.immunizer import init_immunizer

def run_try_immunize(image_path: str = None, mask_mode: str = "full-frame"):
    """Runs a target image through the immunization pipeline and prints SSIM + stage timings."""
    print("==================================================")
    print(" AEGIS Immunization Pipeline CLI Test Script")
    print("==================================================")
    
    # Initialize immunizer model
    init_immunizer()

    if image_path and os.path.exists(image_path):
        print(f"Loading input image: {image_path}")
        img = Image.open(image_path)
    else:
        print("No valid input image provided. Generating synthetic test image (640x480)...")
        img = Image.new("RGB", (640, 480), (120, 180, 240))
        # Draw simple shape pattern for testing
        from PIL import ImageDraw
        draw = ImageDraw.Draw(img)
        draw.rectangle([100, 100, 300, 300], fill=(240, 100, 100))
        draw.ellipse([350, 150, 550, 350], fill=(100, 240, 100))

    w, h = img.size
    print(f"Input dimensions: {w}x{h} px | Mode: {img.mode}")
    print(f"Requested mask mode: {mask_mode}")

    start_time = time.time()
    
    perturbed_img, ssim_score, actual_mask_mode, immunizer_name = immunize(img, mask_mode=mask_mode)
    
    elapsed_ms = int((time.time() - start_time) * 1000)
    label = get_robustness_label(ssim_score)

    output_dir = os.path.join(current_dir, "output")
    os.makedirs(output_dir, exist_ok=True)
    out_path = os.path.join(output_dir, "cli_immunized_output.png")
    perturbed_img.save(out_path, "PNG")

    print("\n---------------- RESULTS ----------------")
    print(f"Immunizer Used          : {immunizer_name.upper()}")
    print(f"Actual Mask Mode        : {actual_mask_mode}")
    print(f"Output Dimensions       : {perturbed_img.size[0]}x{perturbed_img.size[1]} px")
    print(f"SSIM Quality Score      : {ssim_score:.4f} (Target >= 0.95)")
    print(f"Total Processing Time   : {elapsed_ms} ms")
    print(f"Robustness Label        : {label}")
    print(f"Saved Output Image      : {out_path}")
    print("==================================================\n")

if __name__ == "__main__":
    img_arg = sys.argv[1] if len(sys.argv) > 1 else None
    mode_arg = sys.argv[2] if len(sys.argv) > 2 else "full-frame"
    run_try_immunize(img_arg, mode_arg)
