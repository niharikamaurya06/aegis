import base64
import datetime
import io
import json
import os
from jinja2 import Template
from PIL import Image, ImageOps
from app.core.config import STORAGE_DIR

STATIC_EVIDENCE_CHECKLIST = [
    "Timestamped full-screen screenshots showing post URL and account handle",
    "Original source image/video (if available) for comparison",
    "Direct URLs to all instances of the fraudulent post",
    "Archived web page link (e.g. via archive.today or Wayback Machine)",
    "Account handles, usernames, and profile links of the perpetrator"
]

COMPLAINT_TEMPLATE_TEXT = """CYBERCRIME INCIDENT REPORT - SYNTHETIC / MANIPULATED MEDIA
Prepared for Submission to Cybercrime Reporting Portal & Platform Trust/Safety

REPORT METADATA
Report Reference ID: AEGIS-{{ report_id }}
Date Generated (UTC): {{ created_at }}
Date Incident Observed: {{ date_discovered }}
Jurisdiction / Portal: {{ portal_label }}

1. COMPLAINANT & SUSPECT DETAILS
Complainant Capacity: {{ "Direct Victim / Person Depicted" if is_subject else "Third-Party / Authorized Reporter" }}
Platform / Service Involved: {{ platform }}
Suspect Account / Handle: {{ account_handle }}
Reported Content URL(s):
{% if evidence_urls -%}
{% for url in evidence_urls -%}
- {{ url }}
{% endfor -%}
{% else -%}
- Not specified
{% endif %}

2. INCIDENT NARRATIVE & STATEMENT OF FACTS
{{ description }}

3. EVIDENCE PROVIDED
{% if normalized_evidence -%}
{% for item in normalized_evidence -%}
- {{ item.label }}
{% if item.note_or_link %}  Details / Link: {{ item.note_or_link }}
{% endif -%}
{% for att in item.attachments %}  Attached File: {{ att.name }} ({{ (att.size_bytes / 1024) | round(1) }} KB{% if att.mime_type %}, {{ att.mime_type }}{% endif %}){% if att.sha256 %} [SHA-256: {{ att.sha256[:16] }}...]{% endif %}
{% endfor -%}
{% endfor -%}
{% else -%}
- None selected
{% endif %}

4. APPLICABLE STATUTORY CONTEXT
{{ statutory_summary }}

5. DECLARATION & DISCLAIMER
The complainant states that the details above are accurate to the best of their knowledge and are submitted for cybercrime investigation and content takedown review.
Disclaimer: Informational only; this document does not constitute formal legal advice.
"""


def _safe_latin1(text: str) -> str:
    return (text or "").encode("latin-1", "replace").decode("latin-1")


def _portal_and_statutes(region: str) -> tuple[str, str]:
    region_lower = (region or "").lower()
    if "india" in region_lower or region_lower == "in":
        return (
            "India - National Cyber Crime Reporting Portal (https://cybercrime.gov.in | Helpline 1930)",
            "Relevant provisions may include Information Technology Act, 2000 Sections 66D (impersonation), 66E (privacy violation), 67/67A (obscene/explicit electronic transmission), and Bharatiya Nyaya Sanhita (BNS), 2023 Sections 318(4) & 356."
        )
    return (
        "International - Cybercrime Reporting Agencies (FBI IC3 / Europol EC3 / Platform DMCA)",
        "Relevant frameworks may include national cyber-harassment/fraud statutes, FBI IC3 (ic3.gov), Europol EC3, and DMCA Section 512(c) takedown provisions."
    )


def _normalize_evidence(data: dict) -> list[dict]:
    details = data.get("evidence_details") or []
    if details:
        normalized = []
        for item in details:
            if not isinstance(item, dict):
                continue
            label = str(item.get("label") or "").strip()
            if not label:
                continue
            normalized.append({
                "label": label,
                "note_or_link": (item.get("note_or_link") or "").strip(),
                "attachments": item.get("attachments") or [],
            })
        return normalized

    return [
        {"label": str(lbl).strip(), "note_or_link": "", "attachments": []}
        for lbl in (data.get("evidence_provided") or [])
        if str(lbl).strip()
    ]


def _decode_image_for_pdf(data_url: str):
    """Decode a base64 image data URL into an RGB JPEG BytesIO + pixel dimensions."""
    if not data_url or not isinstance(data_url, str) or ";base64," not in data_url:
        return None
    header, b64_body = data_url.split(";base64,", 1)
    if not header.lower().startswith("data:image/"):
        return None
    raw_bytes = base64.b64decode(b64_body)
    img = Image.open(io.BytesIO(raw_bytes))
    img = ImageOps.exif_transpose(img).convert("RGB")
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=88)
    buf.seek(0)
    return buf, img.size


def generate_report_pdf(report_id: int, data: dict) -> str:
    """
    Renders a cybercrime-portal-ready complaint report and compiles it to PDF using fpdf2.
    Includes only selected evidence items, user links/notes, file metadata, and attached photos.
    """
    created_at_str = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
    region = data.get("region", "India")
    portal_label, statutory_summary = _portal_and_statutes(region)
    normalized_evidence = _normalize_evidence(data)
    evidence_urls = [u for u in (data.get("evidence_urls") or []) if str(u).strip()]

    template = Template(COMPLAINT_TEMPLATE_TEXT)
    rendered_text = template.render(
        report_id=report_id,
        created_at=created_at_str,
        date_discovered=data.get("date_discovered") or created_at_str.split(" ")[0],
        portal_label=portal_label,
        platform=data.get("platform", "Unknown"),
        account_handle=data.get("account_handle") or "Not specified",
        is_subject=data.get("is_subject", False),
        description=data.get("description", ""),
        evidence_urls=evidence_urls,
        normalized_evidence=normalized_evidence,
        statutory_summary=statutory_summary,
    )

    try:
        from fpdf import FPDF

        class CybercrimePDFReport(FPDF):
            def header(self):
                self.set_fill_color(15, 23, 42)
                self.set_text_color(248, 250, 252)
                self.set_font("Helvetica", "B", 13)
                self.cell(0, 11, "CYBERCRIME INCIDENT & SYNTHETIC MEDIA REPORT", 0, 1, "C", fill=True)
                self.set_text_color(71, 85, 105)
                self.set_font("Helvetica", "I", 8.5)
                self.cell(0, 6, "Formal Evidentiary Submission for Cybercrime Reporting Portals & Platform Trust/Safety", 0, 1, "C")
                self.ln(2)
                self.set_draw_color(203, 213, 225)
                self.line(10, self.get_y(), 200, self.get_y())
                self.ln(4)

            def footer(self):
                self.set_y(-14)
                self.set_font("Helvetica", "I", 8)
                self.set_text_color(100, 116, 139)
                self.cell(0, 10, f"AEGIS Report ID: AEGIS-{report_id} | Page {self.page_no()} | Informational Only, Not Legal Advice", 0, 0, "C")

        pdf = CybercrimePDFReport()
        pdf.set_auto_page_break(auto=True, margin=18)
        pdf.add_page()

        def section_title(title: str):
            pdf.ln(3)
            pdf.set_x(pdf.l_margin)
            pdf.set_fill_color(241, 245, 249)
            pdf.set_text_color(15, 23, 42)
            pdf.set_font("Helvetica", "B", 10.5)
            pdf.cell(pdf.epw, 7, f"  {_safe_latin1(title)}", 0, 1, "L", fill=True)
            pdf.ln(1.5)

        def kv_row(label: str, value: str):
            pdf.set_x(pdf.l_margin)
            pdf.set_font("Helvetica", "B", 9.5)
            pdf.set_text_color(51, 65, 85)
            pdf.cell(52, 6, _safe_latin1(label), 0, 0)
            pdf.set_font("Helvetica", "", 9.5)
            pdf.set_text_color(15, 23, 42)
            pdf.multi_cell(pdf.epw - 52, 6, _safe_latin1(value))

        # Metadata block
        section_title("CASE & SUBMISSION METADATA")
        kv_row("Report Reference ID:", f"AEGIS-{report_id}")
        kv_row("Generated (UTC):", created_at_str)
        kv_row("Date Observed:", data.get("date_discovered") or created_at_str.split(" ")[0])
        kv_row("Target Portal:", portal_label)

        # Section 1: Complainant & Suspect Details
        section_title("1. COMPLAINANT & SUSPECT DETAILS")
        kv_row("Complainant Role:", "Direct Victim / Person Depicted" if data.get("is_subject", False) else "Third-Party / Authorized Reporter")
        kv_row("Platform / Service:", data.get("platform", "Unknown"))
        kv_row("Suspect Handle / ID:", data.get("account_handle") or "Not specified")
        kv_row("Content URL(s):", ", ".join(evidence_urls) if evidence_urls else "Not specified")

        # Section 2: Incident Narrative
        section_title("2. INCIDENT NARRATIVE & STATEMENT OF FACTS")
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "", 10)
        pdf.set_text_color(15, 23, 42)
        pdf.multi_cell(pdf.epw, 6, _safe_latin1(data.get("description") or "Unauthorized digital manipulation and synthetic media publication."))

        # Section 3: Evidence Provided (only selected items + attached info)
        section_title("3. EVIDENCE PROVIDED")
        attached_photos = []
        if normalized_evidence:
            for item in normalized_evidence:
                pdf.set_x(pdf.l_margin)
                pdf.set_font("Helvetica", "B", 10)
                pdf.set_text_color(15, 23, 42)
                pdf.multi_cell(pdf.epw, 6, _safe_latin1(f"- {item['label']}"))

                if item["note_or_link"]:
                    pdf.set_x(pdf.l_margin + 5)
                    pdf.set_font("Helvetica", "", 9.5)
                    pdf.set_text_color(51, 65, 85)
                    pdf.multi_cell(pdf.epw - 5, 5.5, _safe_latin1(f"Details / Link: {item['note_or_link']}"))

                for att in item["attachments"]:
                    att_name = att.get("name") or "attachment"
                    att_size_kb = round((att.get("size_bytes") or 0) / 1024.0, 1)
                    att_mime = att.get("mime_type") or ""
                    att_hash = att.get("sha256") or ""
                    line = f"Attached File: {att_name} ({att_size_kb} KB"
                    if att_mime:
                        line += f", {att_mime}"
                    line += ")"
                    if att_hash:
                        line += f" [SHA-256: {att_hash[:16]}...]"
                    pdf.set_x(pdf.l_margin + 5)
                    pdf.set_font("Helvetica", "", 9)
                    pdf.set_text_color(51, 65, 85)
                    pdf.multi_cell(pdf.epw - 5, 5.5, _safe_latin1(line))

                    if att.get("image_data_url"):
                        attached_photos.append((item["label"], att_name, att["image_data_url"]))
                pdf.ln(1)
        else:
            pdf.set_x(pdf.l_margin)
            pdf.set_font("Helvetica", "", 10)
            pdf.set_text_color(15, 23, 42)
            pdf.multi_cell(pdf.epw, 6, "- None selected.")

        # Section 4: Applicable Statutory Context & Declaration
        section_title("4. STATUTORY CONTEXT & DECLARATION")
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "", 9.5)
        pdf.set_text_color(51, 65, 85)
        pdf.multi_cell(pdf.epw, 5.5, _safe_latin1(statutory_summary))
        pdf.ln(2)
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "I", 9)
        pdf.multi_cell(
            pdf.epw,
            5.5,
            "Declaration: The information recorded above is submitted in good faith for cybercrime reporting and platform takedown review. Informational only; does not constitute formal legal advice.",
        )

        # Section 5: Attached Photographic Evidence (embedded directly in PDF)
        if attached_photos:
            section_title("5. ATTACHED PHOTOGRAPHIC EVIDENCE")
            for idx, (label, att_name, data_url) in enumerate(attached_photos, start=1):
                try:
                    decoded = _decode_image_for_pdf(data_url)
                    if decoded is None:
                        continue
                    img_buf, (px_w, px_h) = decoded
                    max_w_mm = min(150.0, pdf.epw)
                    max_h_mm = 95.0
                    aspect = px_h / max(1, px_w)
                    draw_w = max_w_mm
                    draw_h = draw_w * aspect
                    if draw_h > max_h_mm:
                        draw_h = max_h_mm
                        draw_w = draw_h / max(1e-6, aspect)

                    if pdf.get_y() + draw_h + 18 > pdf.page_break_trigger:
                        pdf.add_page()

                    pdf.set_x(pdf.l_margin)
                    pdf.set_font("Helvetica", "B", 9.5)
                    pdf.set_text_color(15, 23, 42)
                    pdf.multi_cell(pdf.epw, 6, _safe_latin1(f"Exhibit {idx}: {label} ({att_name})"))
                    pdf.image(img_buf, x=pdf.l_margin, y=pdf.get_y() + 1, w=draw_w, h=draw_h, type="JPEG")
                    pdf.set_y(pdf.get_y() + draw_h + 6)
                except Exception as img_err:
                    pdf.set_x(pdf.l_margin)
                    pdf.set_font("Helvetica", "I", 9)
                    pdf.multi_cell(pdf.epw, 5.5, _safe_latin1(f"Exhibit {idx}: {att_name} (could not embed preview: {img_err})"))

        filename = f"report_AEGIS_{report_id}.pdf"
        output_path = os.path.join(STORAGE_DIR, filename)
        pdf.output(output_path)
        return filename

    except Exception as e:
        print(f"[AEGIS Templates] FPDF unavailable ({e}). Generating text report.")
        filename = f"report_AEGIS_{report_id}.txt"
        output_path = os.path.join(STORAGE_DIR, filename)
        with open(output_path, "w", encoding="utf-8") as f:
            f.write(rendered_text)
        return filename


def load_platforms_config() -> list:
    config_path = os.path.join(os.path.dirname(__file__), "platforms_config.json")
    with open(config_path, "r", encoding="utf-8") as f:
        return json.load(f).get("platforms", [])


def load_legal_config(region: str) -> list:
    config_path = os.path.join(os.path.dirname(__file__), "legal_config.json")
    with open(config_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    region_lower = region.lower()
    disclaimer = data.get("disclaimer", "Informational only; not legal advice.")

    legal_items = []
    if "india" in region_lower or "in" == region_lower:
        india_data = data.get("india", {})
        for prov in india_data.get("provisions", []):
            legal_items.append({
                "title": prov["title"],
                "details": f"{prov['details']} (National Cyber Crime Portal: {india_data.get('portal')} / Helpline {india_data.get('helpline')})",
                "disclaimer": disclaimer
            })
    else:
        intl_data = data.get("international", {})
        for prov in intl_data.get("provisions", []):
            legal_items.append({
                "title": prov["title"],
                "details": f"{prov['details']} (Portal: {intl_data.get('portal')})",
                "disclaimer": disclaimer
            })

    return legal_items
