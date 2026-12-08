import json
from google import genai
from google.genai import types
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from sqlalchemy import or_, select
from app.core.config import settings
from app.models import *


class CandidateScore(BaseModel):
    technician_id: int
    match_score: int = Field(
        description="Score from 0 to 100 based on proximity and workload"
    )
    reason: str = Field(description="Short 1-sentence reason for this ranking")


class AIMatchResult(BaseModel):
    recommended_technician_id: int | None = Field(
        description="ID of the best nearby technician, or null if none exist"
    )
    suggested_priority: RequestPriority = Field(
        description="Urgency inferred from the issue description: low, medium, high, or urgent"
    )
    summary_reason: str = Field(
        description="Clear explanation for why this technician was selected"
    )
    ranked_candidates: list[CandidateScore]


def _gather_nearby_candidates(
    db: Session, req: MaintenanceRequest, exclude_tech_ids: list[int] | None = None
) -> list[dict]:
    req_addr = req.address
    excluded = set(exclude_tech_ids or [])

    # Fetch active technicians in the same city (via either user.address_id or address.user_id)
    stmt = (
        select(User, Address)
        .join(
            Address,
            or_(User.address_id == Address.id, Address.user_id == User.id),
        )
        .where(
            User.role == UserRole.TECHNICIAN,
            User.is_active.is_(True),
            func.lower(func.trim(Address.city)) == req_addr.city.strip().lower(),
        )
    )

    if excluded:
        stmt = stmt.where(User.id.notin_(excluded))

    rows = db.execute(stmt).all()

    seen_tech_ids: set[int] = set()
    candidates = []
    for tech, t_addr in rows:
        if tech.id in seen_tech_ids:
            continue
        seen_tech_ids.add(tech.id)

        active_jobs = (
            db.scalar(
                select(func.count(MaintenanceRequest.id)).where(
                    MaintenanceRequest.assigned_to_id == tech.id,
                    MaintenanceRequest.status.in_(
                        [RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS]
                    ),
                )
            )
            or 0
        )

        same_postal = bool(
            t_addr and t_addr.postal_code.strip() == req_addr.postal_code.strip()
        )
        same_area = bool(
            t_addr
            and t_addr.area_locality.strip().lower()
            == req_addr.area_locality.strip().lower()
        )

        candidates.append(
            {
                "technician_id": tech.id,
                "name": tech.name,
                "area_locality": t_addr.area_locality if t_addr else "Unknown",
                "postal_code": t_addr.postal_code if t_addr else "Unknown",
                "city": t_addr.city if t_addr else "Unknown",
                "same_postal_code": same_postal,
                "same_area_locality": same_area,
                "active_jobs_count": active_jobs,
            }
        )

    # Sort best proximity + lowest workload first
    candidates.sort(
        key=lambda c: (
            not c["same_postal_code"],
            not c["same_area_locality"],
            c["active_jobs_count"],
        )
    )
    return candidates[:8]


def _fallback_match(candidates: list[dict]) -> AIMatchResult:
    if not candidates:
        return AIMatchResult(
            recommended_technician_id=None,
            suggested_priority=RequestPriority.MEDIUM,
            summary_reason="No active technicians registered in this city yet.",
            ranked_candidates=[],
        )

    ranked = []
    for c in candidates:
        score = 50
        if c["same_postal_code"]:
            score += 30
        if c["same_area_locality"]:
            score += 15
        score = max(10, min(100, score - (c["active_jobs_count"] * 10)))

        proximity = (
            "exact postal code match"
            if c["same_postal_code"]
            else (
                "same locality"
                if c["same_area_locality"]
                else f"located in {c['city']}"
            )
        )
        ranked.append(
            CandidateScore(
                technician_id=c["technician_id"],
                match_score=score,
                reason=f"{c['name']} ({proximity}, {c['active_jobs_count']} active jobs).",
            )
        )

    best = ranked[0]
    return AIMatchResult(
        recommended_technician_id=best.technician_id,
        suggested_priority=RequestPriority.MEDIUM,
        summary_reason=best.reason,
        ranked_candidates=ranked,
    )


def recommend_technician_for_request(
    db: Session, req: MaintenanceRequest
) -> AIMatchResult:
    candidates = _gather_nearby_candidates(db, req)
    if not candidates:
        return _fallback_match(candidates)

    if not settings.gemini_api_key:
        return _fallback_match(candidates)

    prompt = f"""
        You are a smart home-service dispatch coordinator.
        Select the best nearby technician for this customer service request.

        Service Request:
        - Category: {req.category.name}
        - Subcategory: {req.subcategory.name if req.subcategory else "General"}
        - Title: {req.title}
        - Description: {req.description}
        - Customer Location: {req.address.area_locality}, {req.address.city} ({req.address.postal_code})

        Nearby Available Technicians in {req.address.city}:
        {json.dumps(candidates, indent=2)}

        Rules:
        1. Prioritize technicians with `same_postal_code: true` or `same_area_locality: true`.
        2. Among nearby technicians, prefer those with fewer `active_jobs_count`.
        3. Infer `suggested_priority` (`urgent` for water flooding/gas/short-circuit, `high` for broken essentials, `medium` for standard repairs, `low` for routine cleaning).
        4. Pick `recommended_technician_id` strictly from the provided `technician_id` values.
    """

    try:
        client = genai.Client(api_key=settings.gemini_api_key.get_secret_value())
        response = client.models.generate_content(
            model=settings.ai_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=AIMatchResult,
                temperature=0.2,
            ),
        )
        if response.text:
            result = AIMatchResult.model_validate_json(response.text)
            valid_ids = {c["technician_id"] for c in candidates}
            if result.recommended_technician_id in valid_ids:
                return result
    except Exception as exc:
        print(f"[AI Matcher Fallback] Gemini error: {exc}")

    return _fallback_match(candidates)
