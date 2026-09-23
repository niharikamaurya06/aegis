import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import STORAGE_DIR
from app.core.db import engine, Base
from app.models.job import DetectionJob, ReportJob, ImmunizationJob  # noqa: F401
from app.api import detect, immunize, report

# Initialize DB tables automatically
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AEGIS API",
    description="AI-Generated Image Security & Detection Platform",
    version="1.0.0"
)

# Enable CORS for local dev & demo
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve generated heatmaps, PDFs, and immunized images as static files
app.mount("/storage", StaticFiles(directory=STORAGE_DIR), name="storage")

# Include Routers (supporting both /api/... and direct routes)
app.include_router(detect.router, prefix="/api/detect", tags=["Detect"])
app.include_router(detect.router, prefix="/detect", tags=["Detect Direct"])

app.include_router(report.router, prefix="/api/report", tags=["Report"])
app.include_router(report.router, prefix="/report", tags=["Report Direct"])

app.include_router(immunize.router, prefix="/api/immunize", tags=["Immunize"])
app.include_router(immunize.router, prefix="/immunize", tags=["Immunize Direct"])

@app.get("/")
def root():
    return {"status": "online", "service": "AEGIS API", "version": "1.0.0"}
