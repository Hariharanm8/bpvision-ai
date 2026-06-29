import os
import asyncio
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.report import Report
from app.repositories.reading_repository import ReadingRepository
from app.config import settings


class ReportService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.reading_repo = ReadingRepository(db)

    async def create_report(
        self,
        user_id: int,
        report_type: str,
        date_from: Optional[datetime],
        date_to: Optional[datetime],
        file_format: str = "pdf",
    ) -> Report:
        report = Report(
            user_id=user_id,
            report_type=report_type,
            status="pending",
            file_format=file_format,
            date_from=date_from,
            date_to=date_to,
        )
        self.db.add(report)
        await self.db.flush()
        await self.db.refresh(report)
        # Trigger async generation (would use Celery in production)
        asyncio.create_task(self._generate_report(report.id, user_id, report_type, date_from, date_to, file_format))
        return report

    async def get_report(self, report_id: int, user_id: int) -> Optional[Report]:
        from sqlalchemy import select
        result = await self.db.execute(
            select(Report).where(Report.id == report_id, Report.user_id == user_id)
        )
        return result.scalar_one_or_none()

    async def _generate_report(
        self,
        report_id: int,
        user_id: int,
        report_type: str,
        date_from: Optional[datetime],
        date_to: Optional[datetime],
        file_format: str,
    ):
        """Background report generation task."""
        from app.database import AsyncSessionLocal
        async with AsyncSessionLocal() as db:
            from sqlalchemy import select
            result = await db.execute(select(Report).where(Report.id == report_id))
            report = result.scalar_one_or_none()
            if not report:
                return
            try:
                report.status = "processing"
                db.add(report)
                await db.commit()

                reading_repo = ReadingRepository(db)
                now = datetime.now(timezone.utc)
                from datetime import timedelta
                if not date_from:
                    days_map = {"daily": 1, "weekly": 7, "monthly": 30, "doctor": 90}
                    date_from = now - timedelta(days=days_map.get(report_type, 30))
                if not date_to:
                    date_to = now

                readings = await reading_repo.get_readings_in_range(user_id, date_from, date_to)

                os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
                file_path = os.path.join(settings.UPLOAD_DIR, f"report_{report_id}.{file_format}")

                if file_format == "pdf":
                    await self._generate_pdf(file_path, readings, report_type, date_from, date_to)
                else:
                    await self._generate_xlsx(file_path, readings, report_type)

                report.status = "done"
                report.file_path = file_path
                report.completed_at = datetime.now(timezone.utc)
            except Exception as e:
                report.status = "failed"
                report.error_message = str(e)
                report.completed_at = datetime.now(timezone.utc)

            db.add(report)
            await db.commit()

    async def _generate_pdf(self, file_path: str, readings, report_type: str, date_from, date_to):
        from reportlab.lib.pagesizes import letter
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet

        doc = SimpleDocTemplate(file_path, pagesize=letter)
        styles = getSampleStyleSheet()
        story = []

        story.append(Paragraph("BPVision AI Blood Pressure Report", styles["Title"]))
        story.append(Paragraph(f"Report Type: {report_type.title()}", styles["Normal"]))
        story.append(Paragraph(
            f"Period: {date_from.strftime('%Y-%m-%d')} to {date_to.strftime('%Y-%m-%d')}",
            styles["Normal"],
        ))
        story.append(Spacer(1, 12))

        if readings:
            data = [["Date", "Systolic", "Diastolic", "Pulse", "Status", "Notes"]]
            for r in readings:
                data.append([
                    r.recorded_at.strftime("%Y-%m-%d %H:%M"),
                    str(r.systolic),
                    str(r.diastolic),
                    str(r.pulse or ""),
                    r.status.replace("_", " ").title(),
                    (r.notes or "")[:40],
                ])
            table = Table(data)
            table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#2C3E50")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F0F0F0")]),
            ]))
            story.append(table)

            avg_sys = sum(r.systolic for r in readings) / len(readings)
            avg_dia = sum(r.diastolic for r in readings) / len(readings)
            story.append(Spacer(1, 12))
            story.append(Paragraph(
                f"Summary: {len(readings)} readings | Average: {avg_sys:.1f}/{avg_dia:.1f} mmHg",
                styles["Normal"],
            ))
        else:
            story.append(Paragraph("No readings found for the selected period.", styles["Normal"]))

        story.append(Spacer(1, 12))
        story.append(Paragraph(
            f"Generated by BPVision AI on {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}",
            styles["Normal"],
        ))
        doc.build(story)

    async def _generate_xlsx(self, file_path: str, readings, report_type: str):
        from openpyxl import Workbook
        from openpyxl.styles import Font, PatternFill

        wb = Workbook()
        ws = wb.active
        ws.title = f"BP Report - {report_type.title()}"

        headers = ["Date", "Systolic", "Diastolic", "Pulse", "Status", "Source", "Notes"]
        header_fill = PatternFill(start_color="2C3E50", end_color="2C3E50", fill_type="solid")
        for col, h in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col, value=h)
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = header_fill

        for row_idx, r in enumerate(readings, 2):
            ws.cell(row=row_idx, column=1, value=r.recorded_at.strftime("%Y-%m-%d %H:%M"))
            ws.cell(row=row_idx, column=2, value=r.systolic)
            ws.cell(row=row_idx, column=3, value=r.diastolic)
            ws.cell(row=row_idx, column=4, value=r.pulse)
            ws.cell(row=row_idx, column=5, value=r.status.replace("_", " ").title())
            ws.cell(row=row_idx, column=6, value=r.source)
            ws.cell(row=row_idx, column=7, value=r.notes or "")

        wb.save(file_path)
