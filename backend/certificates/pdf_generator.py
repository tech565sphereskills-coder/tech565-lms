from io import BytesIO
from pathlib import Path
from django.conf import settings
from django.core.files.base import ContentFile
import qrcode
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas


BRAND_PRIMARY = colors.HexColor("#0056A6")
BRAND_SECONDARY = colors.HexColor("#0099D6")
BRAND_ACCENT = colors.HexColor("#00BFEA")
BRAND_DARK = colors.HexColor("#081B33")
BRAND_TINT = colors.HexColor("#E6F5FC")
BRAND_MUTED = colors.HexColor("#4B5563")


def generate_qr_png_bytes(verify_url: str) -> bytes:
    qr = qrcode.QRCode(version=2, box_size=8, border=2)
    qr.add_data(verify_url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#081B33", back_color="white")
    buf = BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def build_certificate_assets(certificate) -> tuple[bytes, bytes]:
    """
    Generate personalized TECH565 SPHERE SKILLS landscape PDF + scannable QR PNG.
    Saves both files to the Certificate model fields.
    """
    frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:5173").rstrip("/")
    verify_url = f"{frontend_url}/verify-certificate?id={certificate.certificate_id}"
    qr_bytes = generate_qr_png_bytes(verify_url)

    pdf_buf = BytesIO()
    page_w, page_h = landscape(A4)
    c = canvas.Canvas(pdf_buf, pagesize=landscape(A4))
    c.setTitle(f"TECH565 Certificate — {certificate.student_name}")

    # Subtle background tint & double geometric borders
    c.setFillColor(colors.white)
    c.rect(0, 0, page_w, page_h, stroke=0, fill=1)
    c.setStrokeColor(BRAND_PRIMARY)
    c.setLineWidth(4)
    c.roundRect(22, 22, page_w - 44, page_h - 44, 14, stroke=1, fill=0)

    c.setStrokeColor(BRAND_ACCENT)
    c.setLineWidth(1.2)
    c.roundRect(32, 32, page_w - 64, page_h - 64, 10, stroke=1, fill=0)

    # Top brand header + optional TECH565 logo
    logo_path = Path(settings.BASE_DIR).parent / "public" / "images" / "tech565-logo.jpg"
    if logo_path.exists():
        try:
            c.drawImage(
                ImageReader(str(logo_path)),
                54,
                page_h - 102,
                width=52,
                height=52,
                preserveAspectRatio=True,
                mask="auto",
            )
        except Exception:
            pass

    c.setFillColor(BRAND_SECONDARY)
    c.setFont("Helvetica-Bold", 11)
    c.drawCentredString(page_w / 2, page_h - 72, "TECH565 SPHERE SKILLS")

    c.setFillColor(BRAND_DARK)
    c.setFont("Helvetica-Bold", 30)
    c.drawCentredString(page_w / 2, page_h - 114, "Certificate of Completion")

    c.setFillColor(BRAND_MUTED)
    c.setFont("Helvetica", 12)
    c.drawCentredString(page_w / 2, page_h - 144, "This is to proudly certify that")

    # Personalized Student Full Name
    c.setFillColor(BRAND_PRIMARY)
    c.setFont("Helvetica-Bold", 26)
    c.drawCentredString(page_w / 2, page_h - 184, certificate.student_name)
    c.setStrokeColor(BRAND_PRIMARY)
    c.setLineWidth(1.5)
    c.line(page_w / 2 - 190, page_h - 194, page_w / 2 + 190, page_h - 194)

    c.setFillColor(BRAND_MUTED)
    c.setFont("Helvetica", 11)
    c.drawCentredString(
        page_w / 2,
        page_h - 218,
        "has successfully fulfilled all instructional modules, practical assessments, and the final certification examination in",
    )

    c.setFillColor(BRAND_DARK)
    c.setFont("Helvetica-Bold", 18)
    c.drawCentredString(page_w / 2, page_h - 246, certificate.course_title)

    # Training Topics Box
    box_w = page_w - 150
    box_x = 75
    box_y = 148
    box_h = 84
    c.setFillColor(BRAND_TINT)
    c.setStrokeColor(BRAND_SECONDARY)
    c.setLineWidth(0.8)
    c.roundRect(box_x, box_y, box_w, box_h, 8, stroke=1, fill=1)

    c.setFillColor(BRAND_PRIMARY)
    c.setFont("Helvetica-Bold", 9)
    c.drawCentredString(page_w / 2, box_y + box_h - 18, "VERIFIED TRAINING TOPICS & COMPETENCIES")

    topics = list(certificate.training_topics or [])[:4]
    c.setFillColor(BRAND_DARK)
    c.setFont("Helvetica", 10)
    for idx, topic in enumerate(topics):
        col = idx % 2
        row = idx // 2
        tx = box_x + 28 + col * (box_w / 2)
        ty = box_y + box_h - 40 - row * 22
        c.drawString(tx, ty, f"• {str(topic)[:48]}")

    # Bottom Metadata: Completion Date & ID (Left), Signatory (Center), QR Code (Right)
    c.setFillColor(BRAND_MUTED)
    c.setFont("Helvetica-Bold", 8)
    c.drawString(60, 108, "COMPLETION DATE")
    c.setFillColor(BRAND_DARK)
    c.setFont("Helvetica-Bold", 11)
    c.drawString(60, 92, certificate.completion_date.strftime("%B %d, %Y"))

    c.setFillColor(BRAND_MUTED)
    c.setFont("Helvetica-Bold", 8)
    c.drawString(60, 72, "CERTIFICATE ID")
    c.setFillColor(BRAND_PRIMARY)
    c.setFont("Courier-Bold", 10)
    c.drawString(60, 56, certificate.certificate_id)

    # Authorized Signature
    c.setStrokeColor(BRAND_DARK)
    c.setLineWidth(1)
    c.line(page_w / 2 - 90, 90, page_w / 2 + 90, 90)
    c.setFillColor(BRAND_DARK)
    c.setFont("Helvetica-BoldOblique", 13)
    c.drawCentredString(page_w / 2, 98, certificate.issuer_signatory)
    c.setFont("Helvetica-Bold", 10)
    c.drawCentredString(page_w / 2, 74, certificate.issuer_signatory)
    c.setFillColor(BRAND_MUTED)
    c.setFont("Helvetica", 8)
    c.drawCentredString(page_w / 2, 60, certificate.issuer_role)

    # Scannable QR Code
    qr_reader = ImageReader(BytesIO(qr_bytes))
    c.drawImage(qr_reader, page_w - 134, 58, width=72, height=72)
    c.setFillColor(BRAND_SECONDARY)
    c.setFont("Helvetica-Bold", 7)
    c.drawCentredString(page_w - 98, 46, "SCAN TO VERIFY")

    c.showPage()
    c.save()
    pdf_bytes = pdf_buf.getvalue()

    if not certificate.qr_code_image:
        certificate.qr_code_image.save(
            f"{certificate.certificate_id}.png",
            ContentFile(qr_bytes),
            save=False,
        )
    certificate.pdf_file.save(
        f"{certificate.certificate_id}.pdf",
        ContentFile(pdf_bytes),
        save=False,
    )
    certificate.save(update_fields=["qr_code_image", "pdf_file", "updated_at"])
    return pdf_bytes, qr_bytes
