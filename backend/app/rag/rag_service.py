"""
BioLens RAG (Retrieval-Augmented Generation) Clinical Assistant Service.

Pipeline:
1. Loads curated clinical guideline chunks from knowledge_base.json.
2. Embeds chunks once using Gemini `gemini-embedding-001` (batchEmbedContents)
   and caches normalized vectors in index_cache.json (SHA-256 keyed).
3. Performs hybrid retrieval: dense cosine similarity + lexical token overlap
   + mild disease-context boost. Falls back to pure lexical retrieval if offline.
4. Generates grounded, citation-backed responses via `gemini-2.5-flash` using
   prediction context (class, confidence, focus regions, flip-test result),
   retrieved guideline chunks, and recent conversation history.
"""
from __future__ import annotations

import hashlib
import json
import math
import re
import threading
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import httpx
import numpy as np

from ..ml.clinician_note import _get_api_key_candidates, GEMINI_ENDPOINT

RAG_DIR = Path(__file__).resolve().parent
KB_PATH = RAG_DIR / "knowledge_base.json"
CACHE_PATH = RAG_DIR / "index_cache.json"

EMBEDDING_MODEL = "gemini-embedding-001"
EMBED_ENDPOINT = (
    f"https://generativelanguage.googleapis.com/v1beta/models/{EMBEDDING_MODEL}:embedContent"
)
BATCH_EMBED_ENDPOINT = (
    f"https://generativelanguage.googleapis.com/v1beta/models/{EMBEDDING_MODEL}:batchEmbedContents"
)

_STOPWORDS = {
    "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
    "in", "on", "at", "to", "for", "of", "and", "or", "but", "with", "by",
    "this", "that", "it", "its", "as", "from", "about", "what", "which",
    "who", "whom", "how", "why", "when", "where", "can", "could", "should",
    "would", "do", "does", "did", "have", "has", "had", "my", "your", "me",
    "i", "we", "you", "they", "ki", "koto", "kemon", "keno", "korbo", "er",
    "ei", "ta", "ar", "ba", "o", "hole", "hoy", "hobe",
}

_lock = threading.Lock()
_chunks_cache: Optional[List[Dict[str, Any]]] = None
_embeddings_cache: Optional[np.ndarray] = None  # shape (N, D), L2-normalized
_kb_hash_cache: Optional[str] = None


def _tokenize(text: str) -> List[str]:
    tokens = re.findall(r"[a-z0-9]+", (text or "").lower())
    return [t for t in tokens if len(t) > 1 and t not in _STOPWORDS]


def _chunk_text_for_embedding(chunk: Dict[str, Any]) -> str:
    return (
        f"Disease: {chunk.get('disease', '')}. "
        f"Topic: {chunk.get('topic', '')}. "
        f"Source: {chunk.get('source', '')}. "
        f"{chunk.get('text', '')}"
    )


def _compute_kb_hash(raw_bytes: bytes) -> str:
    h = hashlib.sha256()
    h.update(EMBEDDING_MODEL.encode("utf-8"))
    h.update(b":")
    h.update(raw_bytes)
    return h.hexdigest()


def _normalize_rows(mat: np.ndarray) -> np.ndarray:
    norms = np.linalg.norm(mat, axis=1, keepdims=True)
    norms = np.where(norms == 0, 1.0, norms)
    return (mat / norms).astype(np.float32)


def load_knowledge_base() -> Tuple[List[Dict[str, Any]], str]:
    raw = KB_PATH.read_bytes()
    kb_hash = _compute_kb_hash(raw)
    chunks = json.loads(raw.decode("utf-8"))
    if not isinstance(chunks, list):
        raise ValueError("knowledge_base.json must contain a list of chunks.")
    return chunks, kb_hash


def _embed_batch_with_gemini(texts: List[str], timeout_s: float = 30.0) -> Optional[np.ndarray]:
    api_keys = _get_api_key_candidates()
    if not api_keys or not texts:
        return None

    requests_body = {
        "requests": [
            {
                "model": f"models/{EMBEDDING_MODEL}",
                "content": {"parts": [{"text": t}]},
            }
            for t in texts
        ]
    }
    for key in api_keys:
        try:
            resp = httpx.post(
                BATCH_EMBED_ENDPOINT,
                headers={"x-goog-api-key": key},
                json=requests_body,
                timeout=timeout_s,
            )
            resp.raise_for_status()
            data = resp.json()
            embeddings = [item["values"] for item in data.get("embeddings", [])]
            if len(embeddings) == len(texts):
                return _normalize_rows(np.asarray(embeddings, dtype=np.float32))
        except httpx.HTTPStatusError as exc:
            if exc.response.status_code in (400, 401, 403):
                continue
            print(f"Notice: Gemini batch embedding failed ({exc}).")
            return None
        except Exception as exc:
            print(f"Notice: Gemini batch embedding error ({exc}).")
            return None
    return None


def _embed_query_with_gemini(query: str, timeout_s: float = 12.0) -> Optional[np.ndarray]:
    api_keys = _get_api_key_candidates()
    if not api_keys or not query.strip():
        return None

    body = {"content": {"parts": [{"text": query.strip()}]}}
    for key in api_keys:
        try:
            resp = httpx.post(
                EMBED_ENDPOINT,
                headers={"x-goog-api-key": key},
                json=body,
                timeout=timeout_s,
            )
            resp.raise_for_status()
            vec = resp.json().get("embedding", {}).get("values")
            if vec:
                arr = np.asarray(vec, dtype=np.float32)
                norm = float(np.linalg.norm(arr))
                return arr / norm if norm > 0 else arr
        except httpx.HTTPStatusError as exc:
            if exc.response.status_code in (400, 401, 403):
                continue
            return None
        except Exception:
            return None
    return None


def ensure_index(force_rebuild: bool = False) -> Tuple[List[Dict[str, Any]], Optional[np.ndarray]]:
    """
    Ensure the KB chunks and (when available) normalized embedding matrix are loaded.
    Uses a SHA-256 disk cache so server restarts avoid redundant embedding calls.
    """
    global _chunks_cache, _embeddings_cache, _kb_hash_cache

    with _lock:
        chunks, kb_hash = load_knowledge_base()

        if (
            not force_rebuild
            and _chunks_cache is not None
            and _kb_hash_cache == kb_hash
            and _embeddings_cache is not None
        ):
            return _chunks_cache, _embeddings_cache

        _chunks_cache = chunks
        _kb_hash_cache = kb_hash

        # Try loading cached embeddings from disk
        if not force_rebuild and CACHE_PATH.exists():
            try:
                cached = json.loads(CACHE_PATH.read_text(encoding="utf-8"))
                if (
                    cached.get("kb_hash") == kb_hash
                    and cached.get("model") == EMBEDDING_MODEL
                    and len(cached.get("embeddings", [])) == len(chunks)
                ):
                    mat = _normalize_rows(np.asarray(cached["embeddings"], dtype=np.float32))
                    _embeddings_cache = mat
                    return _chunks_cache, _embeddings_cache
            except Exception as exc:
                print(f"Notice: Ignoring unreadable RAG cache ({exc}).")

        # Build fresh embeddings via Gemini API
        texts = [_chunk_text_for_embedding(c) for c in chunks]
        mat = _embed_batch_with_gemini(texts)
        if mat is not None:
            _embeddings_cache = mat
            try:
                CACHE_PATH.write_text(
                    json.dumps(
                        {
                            "kb_hash": kb_hash,
                            "model": EMBEDDING_MODEL,
                            "chunk_count": len(chunks),
                            "embeddings": np.round(mat, 6).tolist(),
                        }
                    ),
                    encoding="utf-8",
                )
            except Exception as exc:
                print(f"Notice: Could not persist RAG index cache ({exc}).")
        else:
            _embeddings_cache = None

        return _chunks_cache, _embeddings_cache


def get_kb_info() -> Dict[str, Any]:
    chunks, _ = load_knowledge_base()
    diseases = sorted({str(c.get("disease", "General")) for c in chunks})
    index_cached = False
    if CACHE_PATH.exists():
        try:
            _, kb_hash = load_knowledge_base()
            cached = json.loads(CACHE_PATH.read_text(encoding="utf-8"))
            index_cached = cached.get("kb_hash") == kb_hash
        except Exception:
            index_cached = False
    return {
        "chunk_count": len(chunks),
        "embedding_model": EMBEDDING_MODEL,
        "index_cached": index_cached,
        "embeddings_loaded": _embeddings_cache is not None,
        "diseases_covered": diseases,
    }


def _lexical_scores(query: str, chunks: List[Dict[str, Any]]) -> np.ndarray:
    """Lightweight BM25-inspired keyword overlap score normalized to [0, 1]."""
    q_tokens = _tokenize(query)
    if not q_tokens:
        return np.zeros(len(chunks), dtype=np.float32)

    doc_tokens_list = [
        _tokenize(f"{c.get('disease', '')} {c.get('topic', '')} {c.get('text', '')}")
        for c in chunks
    ]
    n_docs = len(chunks)
    df: Dict[str, int] = {}
    for dt in doc_tokens_list:
        for tok in set(dt):
            df[tok] = df.get(tok, 0) + 1

    scores = np.zeros(n_docs, dtype=np.float32)
    q_set = set(q_tokens)
    for idx, dt in enumerate(doc_tokens_list):
        if not dt:
            continue
        tf_map: Dict[str, int] = {}
        for tok in dt:
            tf_map[tok] = tf_map.get(tok, 0) + 1
        s = 0.0
        for tok in q_set:
            tf = tf_map.get(tok, 0)
            if tf > 0:
                idf = math.log((n_docs + 1) / (df.get(tok, 0) + 1)) + 1.0
                s += idf * (1.0 + math.log(tf))
        scores[idx] = s

    mx = float(scores.max())
    if mx > 0:
        scores /= mx
    return scores


def retrieve_relevant_chunks(
    query: str,
    prediction_context: Optional[Dict[str, Any]] = None,
    top_k: int = 4,
) -> Tuple[List[Dict[str, Any]], str]:
    """
    Retrieve top-k relevant knowledge-base chunks for a query.
    Returns (retrieved_chunks_with_score, retrieval_mode).
    """
    chunks, emb_matrix = ensure_index()
    if not chunks:
        return [], "none"

    disease = str((prediction_context or {}).get("predicted_disease") or "").lower()
    pred_class = str((prediction_context or {}).get("predicted_class") or "").lower()
    enriched_query = query.strip()
    if disease or pred_class:
        enriched_query = f"{disease} {pred_class}: {enriched_query}"

    lex_scores = _lexical_scores(enriched_query, chunks)

    # Disease-context gentle boost so domain-matching chunks surface naturally
    ctx_boost = np.zeros(len(chunks), dtype=np.float32)
    for idx, c in enumerate(chunks):
        c_dis = str(c.get("disease") or "").lower()
        if disease and (disease in c_dis or c_dis in disease):
            ctx_boost[idx] = 0.08
        elif ("lung" in disease or "pneumonia" in disease or "tuberculosis" in disease) and "lung" in c_dis:
            ctx_boost[idx] = 0.08
        elif c_dis == "general":
            ctx_boost[idx] = 0.02

    retrieval_mode = "lexical"
    combined = lex_scores + ctx_boost

    if emb_matrix is not None:
        q_vec = _embed_query_with_gemini(enriched_query)
        if q_vec is not None and q_vec.shape[0] == emb_matrix.shape[1]:
            dense_scores = emb_matrix @ q_vec  # cosine sim in [-1, 1]
            # Blend dense semantic similarity (primary) with lexical & context boost
            dense_norm = np.clip((dense_scores + 1.0) / 2.0, 0.0, 1.0)
            combined = 0.72 * dense_norm + 0.20 * lex_scores + ctx_boost
            retrieval_mode = "hybrid-gemini"

    top_indices = np.argsort(combined)[::-1][: max(1, min(top_k, len(chunks)))]
    results: List[Dict[str, Any]] = []
    for rank, idx in enumerate(top_indices, start=1):
        c = chunks[int(idx)]
        results.append(
            {
                "ref": rank,
                "id": c.get("id", f"chunk_{idx}"),
                "disease": c.get("disease", "General"),
                "topic": c.get("topic", ""),
                "source": c.get("source", "BioLens Reference"),
                "source_url": c.get("source_url", ""),
                "text": c.get("text", ""),
                "score": round(float(combined[int(idx)]), 4),
            }
        )
    return results, retrieval_mode


def build_suggested_questions(prediction_context: Optional[Dict[str, Any]] = None) -> List[str]:
    ctx = prediction_context or {}
    disease = str(ctx.get("predicted_disease") or "").strip()
    pred_class = str(ctx.get("predicted_class") or "").strip()
    regions = ctx.get("focus_regions") or ctx.get("regions") or []
    top_label = regions[0].get("label") if regions and isinstance(regions[0], dict) else None

    d_low = disease.lower()
    questions: List[str] = []

    if "malaria" in d_low:
        questions.append(f"What confirmatory test is recommended for {pred_class or 'Malaria'}?")
    elif "anemia" in d_low:
        questions.append("Which lab tests (CBC/iron panel) should confirm this Anemia screening?")
    elif "leukemia" in d_low:
        questions.append(f"What does '{pred_class}' mean in the ALL blast classification?")
    elif "lung" in d_low or "pneumonia" in d_low or "tuberculosis" in d_low:
        questions.append(f"How should a doctor confirm this {pred_class or 'chest X-ray'} finding?")
    else:
        questions.append("What confirmatory tests should be done next?")

    if top_label:
        questions.append(f"Why did the model highlight the {top_label} region?")
    else:
        questions.append("How does Grad-CAM decide which region to highlight?")

    questions.append("What does the Occlusion Flip Test prove about this result?")
    return questions[:3]


def _format_prediction_summary(ctx: Optional[Dict[str, Any]], flip_result: Optional[Dict[str, Any]]) -> str:
    if not ctx:
        return "No specific prediction context provided."

    regions = ctx.get("focus_regions") or ctx.get("regions") or []
    region_lines = []
    for i, r in enumerate(regions[:3], start=1):
        loc = r.get("label", "region")
        pct = round(float(r.get("score", 0.0)) * 100, 1)
        area = r.get("area_pct")
        area_str = f", area {area}%" if area is not None else ""
        region_lines.append(f"Focus {i}: {loc} ({pct}% relative activation{area_str})")

    summary: Dict[str, Any] = {
        "disease": ctx.get("predicted_disease"),
        "predicted_class": ctx.get("predicted_class"),
        "confidence_pct": round(float(ctx.get("confidence") or 0.0) * 100, 1),
        "certainty": ctx.get("certainty"),
        "risk_level": ctx.get("risk_level"),
        "focus_regions": region_lines or ["None reported"],
    }
    if ctx.get("probabilities"):
        summary["top_probabilities_pct"] = {
            k: round(float(v) * 100, 1)
            for k, v in sorted(
                ctx["probabilities"].items(),
                key=lambda kv: float(kv[1]),
                reverse=True,
            )[:4]
        }
    if flip_result:
        summary["occlusion_flip_test"] = {
            "original_class": flip_result.get("original_class"),
            "original_confidence_pct": round(float(flip_result.get("original_confidence") or 0.0) * 100, 1),
            "masked_class": flip_result.get("masked_class") or flip_result.get("masked_predicted_class"),
            "masked_original_class_confidence_pct": round(float(flip_result.get("masked_confidence") or 0.0) * 100, 1),
            "confidence_drop_pts": round(float(flip_result.get("confidence_drop") or 0.0) * 100, 1),
            "class_flipped": bool(flip_result.get("class_flipped")),
            "verdict": flip_result.get("verdict"),
        }
    return json.dumps(summary, ensure_ascii=False, indent=2)


def _offline_grounded_answer(
    question: str,
    retrieved: List[Dict[str, Any]],
    prediction_context: Optional[Dict[str, Any]],
) -> str:
    if not retrieved:
        return (
            "I could not reach the Gemini API and no matching reference passages were found. "
            "Please review this automated screening result with a qualified clinician."
        )
    parts: List[str] = []
    if prediction_context:
        cls = prediction_context.get("predicted_class", "")
        dis = prediction_context.get("predicted_disease", "")
        conf = float(prediction_context.get("confidence") or 0.0) * 100
        parts.append(
            f"Based on your current {dis} screening ({cls}, {conf:.1f}% confidence):"
        )
    for item in retrieved[:2]:
        snippet = item["text"]
        if len(snippet) > 360:
            snippet = snippet[:357].rsplit(" ", 1)[0] + "..."
        parts.append(f"{snippet} [{item['ref']}]")
    parts.append("Always confirm automated screening results with a qualified clinician.")
    return " ".join(parts)


def answer_clinical_question(
    question: str,
    prediction_context: Optional[Dict[str, Any]] = None,
    history: Optional[List[Dict[str, str]]] = None,
    flip_result: Optional[Dict[str, Any]] = None,
    top_k: int = 4,
    timeout_s: float = 20.0,
) -> Dict[str, Any]:
    """
    Answer a user/clinician follow-up question grounded in:
      - retrieved knowledge-base guideline passages (with citations)
      - the current BioLens prediction metadata & focus regions
      - optional occlusion flip-test result
    """
    clean_q = (question or "").strip()
    if not clean_q:
        raise ValueError("Question cannot be empty.")

    retrieved, retrieval_mode = retrieve_relevant_chunks(
        clean_q,
        prediction_context=prediction_context,
        top_k=top_k,
    )

    context_blocks = "\n\n".join(
        f"[{c['ref']}] {c['source']} — {c['topic']}:\n{c['text']}"
        for c in retrieved
    )
    pred_block = _format_prediction_summary(prediction_context, flip_result)

    system_instruction = (
        "You are BioLens Clinical RAG Assistant, a conservative, evidence-grounded medical "
        "screening explainer. Follow these rules strictly:\n"
        "1. Answer ONLY using the CURRENT PREDICTION CONTEXT and the RETRIEVED REFERENCES below. "
        "Do not invent statistics, drug dosages, or diagnoses not supported by these sources.\n"
        "2. Cite relevant reference passages inline using brackets like [1], [2].\n"
        "3. Keep answers clear, structured, and concise (typically 3–5 sentences, plain text or short lines, no heavy markdown headers).\n"
        "4. If the user asks in Bengali (বাংলা) or Banglish, reply naturally in the SAME language while keeping medical terms clear and inline citations [1], [2].\n"
        "5. Never give a definitive diagnosis or prescribe medication; always emphasize confirmation by a qualified clinician when appropriate.\n"
        "6. If the retrieved references do not cover a specific question, state that clearly and recommend consulting a clinician."
    )

    contents: List[Dict[str, Any]] = []
    # Include last 6 turns for conversational follow-ups
    for msg in (history or [])[-6:]:
        role = "model" if str(msg.get("role", "")).lower() in ("assistant", "model", "ai") else "user"
        text = str(msg.get("content", "") or "").strip()
        if text:
            contents.append({"role": role, "parts": [{"text": text}]})

    user_turn = (
        f"CURRENT PREDICTION CONTEXT:\n{pred_block}\n\n"
        f"RETRIEVED REFERENCES:\n{context_blocks}\n\n"
        f"USER QUESTION:\n{clean_q}"
    )
    contents.append({"role": "user", "parts": [{"text": user_turn}]})

    payload = {
        "system_instruction": {"parts": [{"text": system_instruction}]},
        "contents": contents,
        "generationConfig": {
            "temperature": 0.25,
            "maxOutputTokens": 650,
            "thinkingConfig": {"thinkingBudget": 0},
        },
    }

    answer_text = ""
    source_mode = "offline-rag"

    api_keys = _get_api_key_candidates()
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
            if text:
                answer_text = text
                source_mode = "gemini-rag"
                break
        except httpx.HTTPStatusError as exc:
            if exc.response.status_code in (400, 401, 403):
                continue
            print(f"Notice: Gemini RAG generation failed ({exc}); using offline grounded fallback.")
            break
        except Exception as exc:
            print(f"Notice: Gemini RAG generation error ({exc}); using offline grounded fallback.")
            break

    if not answer_text:
        answer_text = _offline_grounded_answer(clean_q, retrieved, prediction_context)

    sources = [
        {
            "ref": c["ref"],
            "id": c["id"],
            "disease": c["disease"],
            "topic": c["topic"],
            "source": c["source"],
            "source_url": c["source_url"],
            "excerpt": c["text"][:220] + ("..." if len(c["text"]) > 220 else ""),
            "score": c["score"],
        }
        for c in retrieved
    ]

    return {
        "answer": answer_text,
        "sources": sources,
        "source_mode": source_mode,
        "retrieval_mode": retrieval_mode,
        "suggested_questions": build_suggested_questions(prediction_context),
    }
