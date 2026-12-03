import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.models.job import ReportJob
from app.schemas.schemas import ReportCreate, ReportResponse
from app.services.reporting.templates import (
    generate_report_pdf,
    load_platforms_config,
    load_legal_config,
    STATIC_EVIDENCE_CHECKLIST
)

router = APIRouter()

@router.post("", response_model=ReportResponse)
@router.post("/", response_model=ReportResponse)
async def create_report(payload: ReportCreate, db: Session = Depends(get_db)):
    """
    POST /report endpoint to submit a fraud report, compile a legal PDF document, and fetch platform & legal resources.
    """
    # 1. Create DB record
    report_job = ReportJob(
        platform=payload.platform,
        region=payload.region,
        is_subject=payload.is_subject,
        evidence_refs=json.dumps(payload.evidence_urls),
        template_ref="pending",
        status="generated"
    )
    db.add(report_job)
    db.commit()
    db.refresh(report_job)

    # 2. Generate PDF document using Jinja2 + fpdf2
    payload_data = payload.model_dump() if hasattr(payload, "model_dump") else payload.dict()
    pdf_filename = generate_report_pdf(report_job.id, payload_data)
    pdf_url = f"/storage/{pdf_filename}"

    # 3. Update DB record with template reference
    report_job.template_ref = pdf_url
    db.commit()

    # 4. Load static configs
    platform_links = load_platforms_config()
    legal_info = load_legal_config(payload.region)

    return ReportResponse(
        report_id=report_job.id,
        generated_template_url=pdf_url,
        platform_links=platform_links,
        legal_info=legal_info,
        evidence_checklist=STATIC_EVIDENCE_CHECKLIST,
        status=report_job.status
    )

@router.get("/{report_id}")
async def get_report(report_id: int, db: Session = Depends(get_db)):
    """
    GET /report/{id} endpoint to retrieve metadata of a previously generated report.
    """
    report = db.query(ReportJob).filter(ReportJob.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
        
    evidence_list = []
    if report.evidence_refs:
        try:
            evidence_list = json.loads(report.evidence_refs)
        except Exception:
            evidence_list = []

    return {
        "report_id": report.id,
        "platform": report.platform,
        "region": report.region,
        "is_subject": report.is_subject,
        "evidence_urls": evidence_list,
        "generated_template_url": report.template_ref,
        "status": report.status,
        "created_at": report.created_at.isoformat() if report.created_at else None
    }
