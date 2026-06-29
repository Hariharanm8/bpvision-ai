from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from app.dependencies import CurrentUser, DBSession
from app.schemas.report import ReportGenerateRequest, ReportResponse, ReportStatusResponse
from app.services.report_service import ReportService


router = APIRouter()


@router.post("/generate", response_model=ReportResponse)
async def generate_report(payload: ReportGenerateRequest, current_user: CurrentUser, db: DBSession):
    return await ReportService(db).create_report(
        current_user.id,
        payload.report_type,
        payload.date_from,
        payload.date_to,
        payload.file_format,
    )


@router.get("/{report_id}", response_model=ReportResponse)
async def get_report(report_id: int, current_user: CurrentUser, db: DBSession):
    report = await ReportService(db).get_report(report_id, current_user.id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report


@router.get("/{report_id}/status", response_model=ReportStatusResponse)
async def report_status(report_id: int, current_user: CurrentUser, db: DBSession):
    report = await ReportService(db).get_report(report_id, current_user.id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    progress = {"pending": 5, "processing": 60, "done": 100, "failed": 100}.get(report.status, 0)
    return ReportStatusResponse(
        id=report.id,
        status=report.status,
        progress_pct=progress,
        error_message=report.error_message,
    )


@router.get("/{report_id}/download")
async def download_report(report_id: int, current_user: CurrentUser, db: DBSession):
    report = await ReportService(db).get_report(report_id, current_user.id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report.status != "done" or not report.file_path:
        raise HTTPException(status_code=409, detail="Report is not ready")
    return FileResponse(
        report.file_path,
        media_type="application/octet-stream",
        filename=f"bpvision-report-{report.id}.{report.file_format}",
    )
