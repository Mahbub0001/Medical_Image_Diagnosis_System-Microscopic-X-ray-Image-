"""
Explainability utilities: focus-region extraction from Grad-CAM maps.

Focus regions are derived from the model's own activation map using a
spatial grid-scoring approach — the activation field is divided into a
uniform grid, each cell is scored by its mean activation, and the top-k
cells (above a minimum threshold) are reported as normalized bounding
boxes (x, y, w, h in 0.0–1.0 relative to the original image).

This is dependency-free (pure NumPy) and deterministic, so it works on
CPU-only inference environments (Render, Hugging Face Space) without
requiring scipy or an additional model run.
"""
from typing import Dict, List, Optional
import numpy as np


def extract_focus_regions(cam: np.ndarray, top_k: int = 3, grid: int = 5,
                          min_score: float = 0.12) -> List[Dict]:
    """
    Extract the top-k focus regions from a normalized Grad-CAM activation map.

    Args:
        cam: 2D numpy array in [0, 1] (normalized activations).
        top_k: maximum number of regions to report.
        grid: number of cells per axis for the spatial scoring grid.
        min_score: minimum normalized cell score for a region to be reported.

    Returns:
        List of dicts: {"x", "y", "w", "h", "score"} — all coordinates
        normalized to the original image space (0.0–1.0), sorted by
        descending score. May be empty if the map is diffuse.
    """
    if cam is None or not isinstance(cam, np.ndarray) or cam.size == 0:
        return []

    cam = np.asarray(cam, dtype=np.float32)
    cam_max = float(cam.max()) if cam.size else 0.0
    if cam_max <= 0:
        return []
    cam = cam / cam_max

    gh = cam.shape[0] // grid
    gw = cam.shape[1] // grid
    if gh < 1 or gw < 1:
        return []

    cells = cam[: gh * grid, : gw * grid].reshape(grid, gh, grid, gw)
    cell_scores = cells.mean(axis=(1, 3))  # (grid, grid) normalized 0..1

    # Normalize scores against the best cell so top regions are relative
    best = float(cell_scores.max())
    if best <= 0:
        return []
    rel_scores = cell_scores / best

    rows, cols = np.where(rel_scores >= min_score)
    if len(rows) == 0:
        # Fallback: always surface the single strongest cell
        idx = int(np.argmax(rel_scores))
        rows, cols = [idx // grid], [idx % grid]

    order = np.argsort(rel_scores[rows, cols])[::-1][:top_k]

    regions = []
    for o in order:
        r, c = int(rows[o]), int(cols[o])
        score = float(rel_scores[r, c])
        regions.append({
            "x": round(c / grid, 4),
            "y": round(r / grid, 4),
            "w": round(1.0 / grid, 4),
            "h": round(1.0 / grid, 4),
            "score": round(score, 4),
        })
    return regions


def regions_to_mask(image, regions: Optional[List[Dict]]) -> "np.ndarray":
    """
    Create a masked copy of a PIL image where the given focus regions are
    darkened (occluded) — used for the occlusion flip-test.
    """
    import numpy as _np
    arr = _np.array(image.convert("RGB"), dtype=_np.float32)
    if regions:
        h, w = arr.shape[:2]
        for reg in regions:
            x0, x1 = int(reg["x"] * w), int((reg["x"] + reg["w"]) * w)
            y0, y1 = int(reg["y"] * h), int((reg["y"] + reg["h"]) * h)
            arr[y0:y1, x0:x1] *= 0.05  # near-black occlusion
    return _np.clip(arr, 0, 255).astype(_np.uint8)
