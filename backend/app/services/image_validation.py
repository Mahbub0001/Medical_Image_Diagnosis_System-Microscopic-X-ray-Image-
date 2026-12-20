from PIL import Image
import numpy as np

def estimate_blur_score(pil_image: Image.Image) -> float:
    # Downsize image to max 512px maintaining aspect ratio to prevent large numpy memory allocation
    max_size = 512
    w, h = pil_image.size
    if w > max_size or h > max_size:
        scale = max_size / max(w, h)
        pil_image = pil_image.resize((int(w * scale), int(h * scale)), Image.Resampling.BILINEAR)

    arr = np.array(pil_image.convert("L"), dtype=np.float32)
    if arr.shape[0] < 3 or arr.shape[1] < 3:
        return 0.0

    center = arr[1:-1, 1:-1]
    up = arr[:-2, 1:-1]
    down = arr[2:, 1:-1]
    left = arr[1:-1, :-2]
    right = arr[1:-1, 2:]
    laplacian = -4.0 * center + up + down + left + right
    return float(laplacian.var())

def validate_uploaded_image(file_path: str, disease_key: str | None = None):
    image = Image.open(file_path).convert("RGB")
    width, height = image.size
    blur_score = estimate_blur_score(image)

    # Chest X-rays (especially smooth 512x512 TB radiographs) naturally have lower Laplacian variance
    min_blur = 1.0 if disease_key == "lung" else 15.0

    errors = []
    if width < 100 or height < 100:
        errors.append("Image resolution is too low.")
    if blur_score < min_blur:
        errors.append("Image looks blurry.")
    return {
        "valid": len(errors) == 0,
        "width": width,
        "height": height,
        "blur_score": blur_score,
        "errors": errors,
    }

def resize_image_in_place(file_path: str, max_size: int = 1024) -> bool:
    """
    Resizes the image in place if it exceeds max_size in width or height,
    maintaining aspect ratio and saving it back.
    """
    try:
        with Image.open(file_path) as img:
            w, h = img.size
            if w <= max_size and h <= max_size:
                return False  # No resizing needed
            
            # Calculate new dimensions maintaining aspect ratio
            if w > h:
                new_w = max_size
                new_h = int(h * (max_size / w))
            else:
                new_h = max_size
                new_w = int(w * (max_size / h))
                
            # Resize and save back
            resized_img = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
            
            # Save preserving format if possible
            fmt = img.format if img.format else "PNG"
            resized_img.save(file_path, format=fmt, optimize=True, quality=85)
            return True
    except Exception as e:
        # Silently fail and proceed with original image if resizing has issues
        return False

