from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .core.config import settings
from .db.session import Base, engine
from .api.routes.auth import router as auth_router
from .api.routes.prediction import router as prediction_router
from .api.routes.admin import router as admin_router
from .api.routes.chat import router as chat_router

try:
    Base.metadata.create_all(bind=engine)
except Exception as exc:
    print(f"Notice: Table initialization warning: {exc}")

app = FastAPI(title=settings.app_name, allow_methods=["*"], allow_headers=["*"])

origins = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
    "https://localhost",
    "http://localhost",
    "capacitor://localhost",
    settings.frontend_url,
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=r"(https?://.*|capacitor://.*)",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
Path(settings.report_dir).mkdir(parents=True, exist_ok=True)
Path(settings.heatmap_dir).mkdir(parents=True, exist_ok=True)

app.mount("/static/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")
app.mount("/static/reports", StaticFiles(directory=settings.report_dir), name="reports")
app.mount("/static/heatmaps", StaticFiles(directory=settings.heatmap_dir), name="heatmaps")

app.include_router(auth_router)
app.include_router(prediction_router)
app.include_router(admin_router)
app.include_router(chat_router)

@app.on_event("startup")
def preload_models():
    try:
        from .ml.inference import get_blood_ensemble_model
        print("Pre-warming BioLens Blood Model...")
        get_blood_ensemble_model()
        print("BioLens Blood Model pre-warmed and ready in memory.")
    except Exception as e:
        print(f"Notice: Pre-warming deferred: {e}")

@app.get("/")
def root():
    return {"message": "BioLens API is running"}

@app.get("/health")
@app.head("/health")
def health_check():
    return {"status": "healthy"}