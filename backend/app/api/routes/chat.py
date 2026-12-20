from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ...db.models import Prediction
from ...db.session import SessionLocal
from ...rag.rag_service import (
    answer_clinical_question,
    build_suggested_questions,
    delete_custom_document,
    get_kb_info,
    ingest_custom_document,
    list_kb_documents,
)
from .prediction import reconstruct_prediction_result

router = APIRouter(prefix="/chat", tags=["rag-chat"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatExplainRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=1000)
    prediction_id: Optional[int] = None
    history: List[ChatMessage] = []
    flip_result: Optional[Dict[str, Any]] = None
    prediction_context: Optional[Dict[str, Any]] = None
    top_k: int = Field(default=4, ge=1, le=6)


@router.get("/kb-info")
def rag_kb_info():
    """Return metadata about the curated clinical RAG knowledge base."""
    return get_kb_info()


@router.get("/documents")
def rag_list_documents():
    """List built-in curated guideline sources and custom uploaded documents."""
    return list_kb_documents()


@router.post("/ingest")
async def rag_ingest_document(
    file: UploadFile = File(...),
    title: str = Form(""),
    disease: str = Form("General"),
    source_url: str = Form(""),
):
    """
    Upload a custom clinical guideline (.pdf, .txt, or .md) to extend the RAG
    knowledge base live. Chunks text and immediately rebuilds the vector index.
    """
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 10 MB).")
    try:
        return ingest_custom_document(
            content=content,
            filename=file.filename or "guideline.pdf",
            title=title,
            disease=disease,
            source_url=source_url,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to ingest document: {exc}")


@router.delete("/documents/{doc_id}")
def rag_delete_document(doc_id: str):
    """Remove an uploaded custom guideline document and refresh the vector index."""
    try:
        return delete_custom_document(doc_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to delete document: {exc}")


@router.get("/suggestions/{prediction_id}")
def rag_suggestions(prediction_id: int, db: Session = Depends(get_db)):
    """Return context-aware quick-question suggestions for a prediction."""
    pred = db.query(Prediction).filter(Prediction.id == prediction_id).first()
    if not pred:
        return {"suggested_questions": build_suggested_questions(None)}
    ctx = reconstruct_prediction_result(pred)
    return {"suggested_questions": build_suggested_questions(ctx)}


@router.post("/explain")
def chat_explain(payload: ChatExplainRequest, db: Session = Depends(get_db)):
    """
    RAG-based clinical Q&A endpoint.
    Grounds answers in BioLens's curated WHO/CDC/ASH/NCCN/ATS-IDSA/XAI knowledge
    base plus the exact prediction metadata, focus regions, and optional flip test.
    """
    ctx: Optional[Dict[str, Any]] = payload.prediction_context
    if payload.prediction_id is not None:
        pred = db.query(Prediction).filter(Prediction.id == payload.prediction_id).first()
        if pred:
            ctx = reconstruct_prediction_result(pred)
        elif ctx is None:
            raise HTTPException(status_code=404, detail="Prediction not found")

    try:
        response = answer_clinical_question(
            question=payload.question,
            prediction_context=ctx,
            history=[m.model_dump() for m in payload.history],
            flip_result=payload.flip_result,
            top_k=payload.top_k,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"RAG chat error: {exc}")

    return response
