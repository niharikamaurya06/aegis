from pydantic import BaseModel, Field
from typing import List, Optional

class DetectResponse(BaseModel):
    cnn_score: float
    cnn_confidence_band: str
    ela_heatmap_url: str
    explanation: str

class ReportCreate(BaseModel):
    platform: str
    region: str
    is_subject: bool
    evidence_urls: List[str] = Field(default_factory=list)
    description: str

class PlatformLink(BaseModel):
    name: str
    url: str
    instructions: str

class LegalInfo(BaseModel):
    title: str
    details: str
    disclaimer: str

class ReportResponse(BaseModel):
    report_id: int
    generated_template_url: str
    platform_links: List[PlatformLink]
    legal_info: List[LegalInfo]
    evidence_checklist: List[str]
    status: str

class ImmunizeResponse(BaseModel):
    immunized_image_url: str
    quality_score: float
    protection_strength_label: str
    processing_time_ms: int
