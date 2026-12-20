"""
Clinician-style natural language verdict generation.

Primary path: Google Gemini API (flash model) when GEMINI_API_KEY is set
in the environment (backend/.env or Render/HF Space secrets).
Fallback path: deterministic rule-based template — the app remains fully
functional with no API key.

The generated note is deliberately 2–3 sentences, conservative in tone,
and always ends with a clinical-confirmation disclaimer.
"""
import json
import httpx
from typing import Dict, List, Optional


def _get_api_key() -> str:
    import os
    # 1. Project-configured key (Render env vars / backend/.env via settings)
    try:
        from ..core.config import settings
        cfg = (settings.gemini_api_key or "").strip()
        if cfg:
            return cfg
    except Exception:
        pass
    # 2. Plain environment variable
    return os.environ.get("GEMINI_API_KEY", "").strip()

GEMINI_ENDPOINT = (
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
)


def _template_note(result: Dict, regions: List[Dict]) -> str:
    disease = result.get("predicted_disease", "")
    cls = result.get("predicted_class", "")
    confidence = result.get("confidence", 0.0)
    certainty = result.get("certainty", "")
    risk = result.get("risk_level", "")
    n_regions = len(regions or [])

    if any(k in cls.lower() for k in ("normal", "uninfected", "benign", "healthy")):
        base = (
            f"The model classified this {disease.lower()} sample as '{cls}' "
            f"with {confidence * 100:.1f}% confidence."
        )
        if n_regions:
            base += (
                f" Grad-CAM localization identified {n_regions} activation "
                f"region(s) that most influenced this classification — the "
                "model's decision is spatially anchored rather than diffuse."
            )
        return (
            base
            + " The finding is low-risk, but routine clinical confirmation "
            "remains recommended for all automated screenings."
        )

    base = (
        f"The model identified a '{cls}' finding in this {disease.lower()} "
        f"screening with {confidence * 100:.1f}% confidence ({certainty} "
        f"certainty, {risk.lower()} risk)."
    )
    if n_regions:
        top = regions[0]
        base += (
            f" Explainability analysis shows the decisive activation is "
            f"concentrated in the {top['y'] < 0.5 and 'upper' or 'lower'}-"
            f"{top['x'] < 0.5 and 'left' or 'right'} portion of the image "
            f"({top['score'] * 100:.0f}% relative activation intensity), "
            "which supports a spatially specific morphological finding."
        )
    return base + " This result requires review and confirmation by a qualified clinician or pathologist."


def generate_clinician_note(result: Dict, regions: Optional[List[Dict]] = None,
                            patient_name: str = "User",
                            timeout_s: float = 15.0) -> str:
    """
    Generate a short clinician-style explanation for a prediction.
    Uses Gemini when GEMINI_API_KEY is available; falls back to a
    rule-based template otherwise.
    """
    regions = regions or []
    api_key = _get_api_key()

    if api_key:
        try:
            prompt = (
                "You are a careful medical screening AI assistant. Write a "
                "2-3 sentence clinician-style summary of this automated "
                f"screening result. Be conservative, factual, and end by "
                "stating that a qualified clinician must confirm the result.\n\n"
                "RESULT: " + json.dumps({
                    "patient": patient_name,
                    "disease": result.get("predicted_disease"),
                    "class": result.get("predicted_class"),
                    "confidence": result.get("confidence"),
                    "certainty": result.get("certainty"),
                    "risk_level": result.get("risk_level"),
                }) + "\n\nFOCUS REGIONS (normalized bounding boxes on the image, "
                "activation intensity already explained): "
                + json.dumps(regions[:3])
            )
            resp = httpx.post(
                GEMINI_ENDPOINT,
                headers={"x-goog-api-key": api_key},
                json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {
                        "temperature": 0.3,
                        "maxOutputTokens": 300,
                    },
                },
                timeout=timeout_s,
            )
            resp.raise_for_status()
            data = resp.json()
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            return " ".join(text.strip().split())
        except Exception as exc:
            print(f"Notice: Gemini clinician-note generation failed ({exc}); using template fallback.")

    return _template_note(result, regions)
