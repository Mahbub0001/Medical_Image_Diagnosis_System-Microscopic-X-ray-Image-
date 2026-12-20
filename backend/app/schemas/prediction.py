from pydantic import BaseModel
from typing import Any, Dict, List, Optional

class FocusRegion(BaseModel):
    x: float
    y: float
    w: float
    h: float
    score: float
    peak: Optional[float] = None
    area_pct: Optional[float] = None
    label: Optional[str] = None

class PredictionResponse(BaseModel):
    predicted_disease: str
    predicted_class: str
    confidence: float
    certainty: str
    risk_level: str
    probabilities: Dict[str, float]
    suggestion: str
    focus_regions: List[Dict[str, Any]] = []
    regions: List[Dict[str, Any]] = []
    clinician_note: Optional[str] = None
    clinician_note_source: Optional[str] = None
    heatmap_url: Optional[str] = None
    report_url: Optional[str] = None
