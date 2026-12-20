"""
Clinician-style natural language verdict generation.

Primary path: Google Gemini API (gemini-2.5-flash) when GEMINI_API_KEY is set
in backend/.env or environment variables.
Fallback path: deterministic rule-based template — the app remains fully
functional with no API key or if the API request fails.

The generated note is deliberately 2–3 sentences, conservative in tone,
and always ends with a clinical-confirmation recommendation.
"""
import json
import os
from typing import Dict, List, Optional, Tuple
import httpx


def _get_api_key_candidates() -> List[str]:
    """
    Collect candidate Gemini API keys in priority order:
    1) settings.gemini_api_key (Render/HF env var or .env)
    2) plain OS environment variable GEMINI_API_KEY
    3) backend/.env GEMINI_API_KEY (in case a stale OS placeholder overrides .env)
    """
    candidates: List[str] = []

    def _add(val: Optional[str]) -> None:
        cleaned = (val or "").strip().strip('"').strip("'")
        if cleaned and cleaned not in candidates:
            candidates.append(cleaned)

    try:
        from ..core.config import settings
        _add(settings.gemini_api_key)
    except Exception:
        pass

    _add(os.environ.get("GEMINI_API_KEY", ""))

    # Direct fallback read from .env files next to backend/
    from pathlib import Path
    import re
    for env_path in (
        Path(__file__).resolve().parents[2] / ".env",
        Path(".env"),
    ):
        try:
            if env_path.exists():
                text = env_path.read_text(encoding="utf-8", errors="ignore")
                match = re.search(r"^\s*GEMINI_API_KEY\s*=\s*(.+?)\s*$", text, re.M)
                if match:
                    _add(match.group(1))
        except Exception:
            pass

    return candidates


GEMINI_ENDPOINT = (
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
)


def _region_label(reg: Dict) -> str:
    if reg.get("label"):
        return str(reg["label"])
    cy = float(reg.get("y", 0.5)) + float(reg.get("h", 0.0)) / 2.0
    cx = float(reg.get("x", 0.5)) + float(reg.get("w", 0.0)) / 2.0
    vert = "upper" if cy < 0.36 else ("lower" if cy > 0.64 else "mid")
    horiz = "left" if cx < 0.36 else ("right" if cx > 0.64 else "center")
    if vert == "mid" and horiz == "center":
        return "center"
    if horiz == "center":
        return f"{vert}-center"
    if vert == "mid":
        return f"mid-{horiz}"
    return f"{vert}-{horiz}"


def _recommended_test(disease: str, cls: str) -> str:
    d = (disease or "").lower()
    c = (cls or "").lower()
    if any(k in c for k in ("normal", "uninfected", "benign", "healthy")):
        return "routine clinical confirmation"
    if "malaria" in d:
        return "RDT or thick/thin blood smear confirmation"
    if "anemia" in d:
        return "CBC and peripheral smear review by a hematologist"
    if "leukemia" in d:
        return "hematologist review with CBC, differential, and confirmatory testing"
    if "lung" in d or "pneumonia" in d or "tuberculosis" in d:
        return "qualified radiologist review and appropriate clinical correlation"
    return "confirmation by a qualified clinician or pathologist"


def _template_note(result: Dict, regions: List[Dict]) -> str:
    disease = result.get("predicted_disease", "") or "screening"
    cls = result.get("predicted_class", "") or "unknown"
    confidence = float(result.get("confidence", 0.0) or 0.0)
    certainty = result.get("certainty", "") or "Unknown"
    risk = result.get("risk_level", "") or "Review Needed"
    regions = regions or []
    rec_test = _recommended_test(disease, cls)

    if any(k in cls.lower() for k in ("normal", "uninfected", "benign", "healthy")):
        line1 = (
            f"Automated {disease.lower()} screening indicates '{cls}' "
            f"with {confidence * 100:.1f}% confidence ({certainty.lower()} certainty)."
        )
        if regions:
            top = regions[0]
            line2 = (
                f" Highest Grad-CAM attention is localized to the {_region_label(top)} region "
                f"({float(top.get('score', 0)) * 100:.0f}% activation)."
            )
        else:
            line2 = ""
        return f"{line1}{line2} This is a low-risk screening output; {rec_test} is recommended."

    line1 = (
        f"High model confidence ({confidence * 100:.1f}%, {certainty.lower()} certainty, "
        f"{risk.lower()}) suggests '{cls}' in this {disease.lower()} screening."
    )
    if regions:
        top = regions[0]
        top_desc = (
            f" Primary activation is concentrated in the {_region_label(top)} region "
            f"({float(top.get('score', 0)) * 100:.0f}% activation)"
        )
        if len(regions) > 1:
            sec = regions[1]
            line2 = (
                f"{top_desc}, with secondary focus in the {_region_label(sec)} area "
                f"({float(sec.get('score', 0)) * 100:.0f}% activation)."
            )
        else:
            line2 = f"{top_desc}."
    else:
        line2 = ""

    return f"{line1}{line2} Recommend {rec_test}."


def generate_clinician_note_with_source(
    result: Dict,
    regions: Optional[List[Dict]] = None,
    patient_name: str = "User",
    timeout_s: float = 15.0,
) -> Tuple[str, str]:
    """
    Generate a short 3-line clinician-style explanation for a prediction.
    Returns (note_text, source) where source is "gemini" or "template".
    """
    regions = regions or []
    api_keys = _get_api_key_candidates()

    if api_keys:
        region_summary = [
            {
                "rank": i + 1,
                "location": _region_label(r),
                "activation_pct": round(float(r.get("score", 0.0)) * 100, 1),
                "area_pct": r.get("area_pct"),
            }
            for i, r in enumerate(regions[:3])
        ]
        prompt = (
            "You are a careful medical screening AI assistant. Write exactly 3 concise "
            "sentences (clinician-note style, no bullet points, no markdown, no patient "
            "name needed) explaining this automated screening result:\n"
            "1) Primary finding and what the top highlighted region suggests morphologically.\n"
            "2) Secondary focus region (if provided) or certainty context.\n"
            "3) Conservative next step recommending appropriate confirmation by a clinician.\n\n"
            "RESULT: " + json.dumps({
                "disease": result.get("predicted_disease"),
                "class": result.get("predicted_class"),
                "confidence_pct": round(float(result.get("confidence", 0.0) or 0.0) * 100, 1),
                "certainty": result.get("certainty"),
                "risk_level": result.get("risk_level"),
            }) + "\n\nTOP FOCUS REGIONS (from Grad-CAM): "
            + json.dumps(region_summary)
        )
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.3,
                "maxOutputTokens": 400,
                "thinkingConfig": {"thinkingBudget": 0},
            },
        }
        for api_key in api_keys:
            try:
                resp = httpx.post(
                    GEMINI_ENDPOINT,
                    headers={"x-goog-api-key": api_key},
                    json=payload,
                    timeout=timeout_s,
                )
                resp.raise_for_status()
                data = resp.json()
                parts = data["candidates"][0]["content"]["parts"]
                text = " ".join(p.get("text", "") for p in parts if isinstance(p, dict)).strip()
                clean = " ".join(text.split())
                if clean:
                    return clean, "gemini"
            except httpx.HTTPStatusError as exc:
                # Retry next candidate key if this one is invalid/unauthorized
                if exc.response.status_code in (400, 401, 403):
                    continue
                print(f"Notice: Gemini clinician-note generation failed ({exc}); using template fallback.")
                break
            except Exception as exc:
                print(f"Notice: Gemini clinician-note generation failed ({exc}); using template fallback.")
                break

    return _template_note(result, regions), "template"


def generate_clinician_note(
    result: Dict,
    regions: Optional[List[Dict]] = None,
    patient_name: str = "User",
    timeout_s: float = 15.0,
) -> str:
    """Backward-compatible helper returning only the clinician note string."""
    note, _source = generate_clinician_note_with_source(
        result, regions=regions, patient_name=patient_name, timeout_s=timeout_s
    )
    return note
