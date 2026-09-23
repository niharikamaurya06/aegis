import os
import json
import datetime
from jinja2 import Template
from app.core.config import STORAGE_DIR

STATIC_EVIDENCE_CHECKLIST = [
    "Timestamped full-screen screenshots showing post URL and account handle",
    "Original source image/video (if available) for comparison",
    "Direct URLs to all instances of the fraudulent post",
    "Archived web page link (e.g. via archive.today or Wayback Machine)",
    "Account handles, usernames, and profile links of the perpetrator"
]

COMPLAINT_TEMPLATE_TEXT = """
FORMAL INCIDENT COMPLAINT & DEEPFAKE FRAUD NOTICE
Date Generated: {{ created_at }}
Report Reference ID: AEGIS-{{ report_id }}

INCIDENT SUMMARY:
Platform Involved: {{ platform }}
Jurisdiction / Region: {{ region }}
Subject Status: {{ "Complainant is the direct subject of manipulation" if is_subject else "Third-party report of unauthorized deepfake/fraud" }}

DESCRIPTION OF FRAUDULENT ACTIVITY:
{{ description }}

EVIDENCE REFERENCES:
{% if evidence_urls %}
{% for url in evidence_urls %}
- {{ url }}
{% endfor %}
{% else %}
- No direct external URLs supplied at initial submission.
{% endif %}

LEGAL & REGULATORY DECLARATION:
This report documents unauthorized digital media manipulation, synthetic media impersonation, and/or deceptive deepfake publication. 

Notice: Information provided herein is compiled for reporting and evidentiary documentation purposes.
Disclaimer: Informational only; not legal advice.
"""

def generate_report_pdf(report_id: int, data: dict) -> str:
    """
    Renders Jinja2 complaint template and compiles it to a PDF using fpdf2.
    If fpdf2 is not installed, generates a formatted text/HTML report file.
    Saves report in STORAGE_DIR and returns filename.
    """
    created_at_str = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
    template = Template(COMPLAINT_TEMPLATE_TEXT)
    rendered_text = template.render(
        report_id=report_id,
        created_at=created_at_str,
        platform=data.get("platform", "Unknown"),
        region=data.get("region", "Global"),
        is_subject=data.get("is_subject", False),
        description=data.get("description", ""),
        evidence_urls=data.get("evidence_urls", [])
    )

    try:
        from fpdf import FPDF
        
        class PDFReportGenerator(FPDF):
            def header(self):
                self.set_font('Helvetica', 'B', 16)
                self.cell(0, 10, 'AEGIS - Formal Cyber Incident Report', 0, 1, 'C')
                self.set_font('Helvetica', 'I', 10)
                self.cell(0, 5, 'AI-Generated Image Security & Incident Documentation Platform', 0, 1, 'C')
                self.ln(5)
                self.set_line_width(0.5)
                self.line(10, self.get_y(), 200, self.get_y())
                self.ln(5)

            def footer(self):
                self.set_y(-15)
                self.set_font('Helvetica', 'I', 8)
                self.cell(0, 10, f'Page {self.page_no()} | AEGIS Image Safety - Informational Only, Not Legal Advice', 0, 0, 'C')

        pdf = PDFReportGenerator()
        pdf.add_page()
        pdf.set_font('Helvetica', '', 11)

        for line in rendered_text.strip().split('\n'):
            line_clean = line.encode('latin-1', 'replace').decode('latin-1')
            if line_clean.startswith('FORMAL') or line_clean.startswith('INCIDENT SUMMARY') or line_clean.startswith('DESCRIPTION') or line_clean.startswith('EVIDENCE') or line_clean.startswith('LEGAL'):
                pdf.set_font('Helvetica', 'B', 12)
                pdf.ln(3)
                pdf.cell(0, 8, line_clean, 0, 1)
                pdf.set_font('Helvetica', '', 11)
            else:
                pdf.multi_cell(0, 6, line_clean)

        pdf.ln(5)
        pdf.set_font('Helvetica', 'B', 11)
        pdf.cell(0, 8, "RECOMMENDED EVIDENCE CHECKLIST:", 0, 1)
        pdf.set_font('Helvetica', '', 10)
        for item in STATIC_EVIDENCE_CHECKLIST:
            item_clean = f"[ ] {item}".encode('latin-1', 'replace').decode('latin-1')
            pdf.cell(0, 6, item_clean, 0, 1)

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
            f.write("\n\nRECOMMENDED EVIDENCE CHECKLIST:\n")
            for item in STATIC_EVIDENCE_CHECKLIST:
                f.write(f"[ ] {item}\n")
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
