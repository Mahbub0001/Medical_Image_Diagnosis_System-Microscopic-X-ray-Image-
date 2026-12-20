"""
Explainability utilities: focus-region extraction and occlusion masking
from Grad-CAM activation maps.

Primary path: connected-component blob detection via scipy.ndimage.label()
with a mean-activation threshold, returning tight normalized bounding boxes
for the top-k activation blobs.

Fallback path: deterministic pure-NumPy spatial grid scoring when scipy is
unavailable or when thresholding yields no discrete blobs.
"""
from typing import Dict, List, Optional
import numpy as np

try:
    from scipy.ndimage import label as _nd_label
    _HAS_SCIPY = True
except ImportError:
    _nd_label = None
    _HAS_SCIPY = False


def _location_label(cx: float, cy: float) -> str:
    """Convert normalized region centroid (0..1, 0..1) to a readable label."""
    if cy < 0.36:
        vert = "upper"
    elif cy > 0.64:
        vert = "lower"
    else:
        vert = "mid"

    if cx < 0.36:
        horiz = "left"
    elif cx > 0.64:
        horiz = "right"
    else:
        horiz = "center"

    if vert == "mid" and horiz == "center":
        return "center"
    if horiz == "center":
        return f"{vert}-center"
    if vert == "mid":
        return f"mid-{horiz}"
    return f"{vert}-{horiz}"


def _build_region(x: float, y: float, w: float, h: float,
                  score: float, peak: float, area_pct: float) -> Dict:
    cx = x + w / 2.0
    cy = y + h / 2.0
    return {
        "x": round(max(0.0, min(1.0, float(x))), 4),
        "y": round(max(0.0, min(1.0, float(y))), 4),
        "w": round(max(0.02, min(1.0 - max(0.0, float(x)), float(w))), 4),
        "h": round(max(0.02, min(1.0 - max(0.0, float(y)), float(h))), 4),
        "score": round(max(0.0, min(1.0, float(score))), 4),
        "peak": round(max(0.0, min(1.0, float(peak))), 4),
        "area_pct": round(max(0.0, min(100.0, float(area_pct))), 2),
        "label": _location_label(cx, cy),
    }


def _extract_blobs_scipy(cam: np.ndarray, top_k: int, min_score: float) -> List[Dict]:
    h, w = cam.shape
    total_px = float(h * w)
    min_blob_px = max(12, int(total_px * 0.005))

    mean_act = float(cam.mean())
    # Try progressively tighter thresholds if the whole frame collapses into 1 huge blob
    candidates: List[Dict] = []
    for threshold in (max(mean_act * 1.15, 0.45), max(mean_act * 1.45, 0.60), max(mean_act, 0.30)):
        mask = cam >= threshold
        labeled, num_features = _nd_label(mask)
        if num_features == 0:
            continue

        blobs: List[Dict] = []
        for lbl in range(1, num_features + 1):
            ys, xs = np.where(labeled == lbl)
            if ys.size < min_blob_px:
                continue
            vals = cam[ys, xs]
            mean_score = float(vals.mean())
            peak_score = float(vals.max())
            if peak_score < min_score:
                continue
            x0, x1 = int(xs.min()), int(xs.max()) + 1
            y0, y1 = int(ys.min()), int(ys.max()) + 1
            area_pct = (ys.size / total_px) * 100.0
            blobs.append(
                _build_region(
                    x=x0 / w,
                    y=y0 / h,
                    w=(x1 - x0) / w,
                    h=(y1 - y0) / h,
                    score=mean_score,
                    peak=peak_score,
                    area_pct=area_pct,
                )
            )

        if not blobs:
            continue

        # Sort by mean activation (tie-break by peak activation)
        blobs.sort(key=lambda r: (r["score"], r["peak"]), reverse=True)
        # Skip single-blob threshold that swallowed >75% of the image if a tighter threshold exists
        if len(blobs) == 1 and blobs[0]["w"] * blobs[0]["h"] > 0.75 and threshold < 0.60:
            candidates = blobs
            continue
        return blobs[:top_k]

    return candidates[:top_k]


def _extract_grid_numpy(cam: np.ndarray, top_k: int, grid: int,
                        min_score: float) -> List[Dict]:
    gh = cam.shape[0] // grid
    gw = cam.shape[1] // grid
    if gh < 1 or gw < 1:
        return []

    cells = cam[: gh * grid, : gw * grid].reshape(grid, gh, grid, gw)
    cell_scores = cells.mean(axis=(1, 3))
    cell_peaks = cells.max(axis=(1, 3))

    rows, cols = np.where(cell_scores >= min_score)
    if len(rows) == 0:
        idx = int(np.argmax(cell_scores))
        rows, cols = np.array([idx // grid]), np.array([idx % grid])

    order = np.argsort(cell_scores[rows, cols])[::-1][:top_k]
    cell_area_pct = (100.0 / (grid * grid))

    regions = []
    for o in order:
        r, c = int(rows[o]), int(cols[o])
        regions.append(
            _build_region(
                x=c / grid,
                y=r / grid,
                w=1.0 / grid,
                h=1.0 / grid,
                score=float(cell_scores[r, c]),
                peak=float(cell_peaks[r, c]),
                area_pct=cell_area_pct,
            )
        )
    return regions


def extract_focus_regions(cam: np.ndarray, top_k: int = 3, grid: int = 5,
                          min_score: float = 0.12) -> List[Dict]:
    """
    Extract the top-k focus regions from a Grad-CAM activation map.

    Args:
        cam: 2D numpy array of activations (normalized to [0, 1]).
        top_k: maximum number of regions to report.
        grid: fallback grid size per axis if scipy is unavailable.
        min_score: minimum activation score for a region to be reported.

    Returns:
        List of dicts: {"x", "y", "w", "h", "score", "peak", "area_pct", "label"}
        with coordinates normalized to 0.0–1.0, sorted by descending score.
    """
    if cam is None or not isinstance(cam, np.ndarray) or cam.size == 0:
        return []

    cam = np.asarray(cam, dtype=np.float32)
    cam = np.nan_to_num(cam, nan=0.0, posinf=0.0, neginf=0.0)
    cam_max = float(cam.max()) if cam.size else 0.0
    if cam_max <= 0:
        return []
    cam = np.clip(cam / cam_max, 0.0, 1.0)

    if _HAS_SCIPY:
        regions = _extract_blobs_scipy(cam, top_k=top_k, min_score=min_score)
        if regions:
            return regions

    return _extract_grid_numpy(cam, top_k=top_k, grid=grid, min_score=min_score)


def regions_to_mask(image, regions: Optional[List[Dict]]) -> np.ndarray:
    """
    Create a masked copy of a PIL image where the given focus regions are
    blacked out (occluded) — used for the occlusion flip-test.
    """
    arr = np.array(image.convert("RGB"), dtype=np.float32)
    if regions:
        h, w = arr.shape[:2]
        for reg in regions:
            x = float(reg.get("x", 0.0))
            y = float(reg.get("y", 0.0))
            rw = float(reg.get("w", 0.0))
            rh = float(reg.get("h", 0.0))
            x0 = max(0, min(w, int(round(x * w))))
            x1 = max(0, min(w, int(round((x + rw) * w))))
            y0 = max(0, min(h, int(round(y * h))))
            y1 = max(0, min(h, int(round((y + rh) * h))))
            if x1 > x0 and y1 > y0:
                arr[y0:y1, x0:x1] *= 0.05  # near-black occlusion
    return np.clip(arr, 0, 255).astype(np.uint8)
