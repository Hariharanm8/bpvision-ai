import os
import uuid
from datetime import datetime, timezone
from typing import Dict

import httpx
from fastapi import APIRouter, File, HTTPException, UploadFile

from app.config import settings
from app.dependencies import CurrentUser


router = APIRouter()
OCR_JOBS: Dict[str, dict] = {}


def _ai_pipeline_url() -> str:
    return os.getenv("AI_PIPELINE_URL", "http://localhost:8001").rstrip("/")


@router.post("/upload")
async def upload_image(current_user: CurrentUser, file: UploadFile = File(...)):
    content = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(status_code=413, detail="Uploaded image exceeds maximum size")

    job_id = str(uuid.uuid4())
    OCR_JOBS[job_id] = {
        "job_id": job_id,
        "user_id": current_user.id,
        "status": "processing",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "filename": file.filename,
    }

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            response = await client.post(
                f"{_ai_pipeline_url()}/api/v1/ocr/extract",
                files={"file": (file.filename or "bp-image.jpg", content, file.content_type or "image/jpeg")},
            )
            response.raise_for_status()
        result = response.json()
        OCR_JOBS[job_id].update(status="done", result=result)
    except Exception as exc:
        OCR_JOBS[job_id].update(
            status="failed",
            error=str(exc),
            result={
                "is_valid": False,
                "reading": None,
                "error": "OCR pipeline unavailable or failed",
            },
        )

    return {"job_id": job_id, "status": OCR_JOBS[job_id]["status"]}


@router.get("/{job_id}/status")
async def job_status(job_id: str, current_user: CurrentUser):
    job = OCR_JOBS.get(job_id)
    if not job or job["user_id"] != current_user.id:
        raise HTTPException(status_code=404, detail="OCR job not found")
    return {k: v for k, v in job.items() if k != "result"}


@router.get("/{job_id}/result")
async def job_result(job_id: str, current_user: CurrentUser):
    job = OCR_JOBS.get(job_id)
    if not job or job["user_id"] != current_user.id:
        raise HTTPException(status_code=404, detail="OCR job not found")
    if job["status"] == "processing":
        raise HTTPException(status_code=202, detail="OCR job is still processing")
    return job.get("result", {})
