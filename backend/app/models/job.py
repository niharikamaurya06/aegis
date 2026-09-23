import datetime
from sqlalchemy import Column, Integer, Float, String, Boolean, DateTime, Text
from app.core.db import Base

class DetectionJob(Base):
    __tablename__ = "detection_jobs"

    id = Column(Integer, primary_key=True, index=True)
    image_ref = Column(String(500), nullable=False)
    cnn_score = Column(Float, nullable=False)
    ela_heatmap_ref = Column(String(500), nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class ReportJob(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    platform = Column(String(100), nullable=False)
    region = Column(String(100), nullable=False)
    is_subject = Column(Boolean, nullable=False, default=False)
    evidence_refs = Column(Text, nullable=True)  # JSON string of URLs/refs
    template_ref = Column(String(500), nullable=False)
    status = Column(String(50), default="generated")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class ImmunizationJob(Base):
    __tablename__ = "immunization_jobs"

    id = Column(Integer, primary_key=True, index=True)
    original_image_ref = Column(String(500), nullable=False)
    immunized_image_ref = Column(String(500), nullable=False)
    ssim_score = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
