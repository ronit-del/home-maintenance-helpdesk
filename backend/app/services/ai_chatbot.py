import json

from google import genai
from google.genai import types
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import (
    AIChatMessage,
    Bill,
    Category,
    MaintenanceRequest,
    User,
    UserRole,
)
from app.schemas.ai_chat import GeminiChatStructuredOutput


def _build_user_context(db: Session, user: User) -> dict:
    # 1. Recent maintenance requests for this user
    req_stmt = (
        select(MaintenanceRequest).order_by(MaintenanceRequest.id.desc()).limit(5)
    )
    if user.role == UserRole.TECHNICIAN:
        req_stmt = req_stmt.where(MaintenanceRequest.assigned_to_id == user.id)
    elif user.role == UserRole.RESIDENT:
        req_stmt = req_stmt.where(MaintenanceRequest.created_by_id == user.id)

    requests = db.scalars(req_stmt).all()
    req_summary = [
        {
            "id": r.id,
            "title": r.title,
            "status": r.status.value,
            "priority": r.priority.value,
            "category": r.category.name if r.category else "General",
            "assigned_technician": (
                r.assigned_to.name if r.assigned_to else "Unassigned"
            ),
            "estimated_total": str(r.estimated_total),
        }
        for r in requests
    ]

    # 2. Recent bills (for residents)
    bills_summary = []
    if user.role == UserRole.RESIDENT:
        bills = db.scalars(
            select(Bill)
            .where(Bill.resident_id == user.id)
            .order_by(Bill.id.desc())
            .limit(5)
        ).all()
        bills_summary = [
            {
                "bill_id": b.id,
                "request_id": b.request_id,
                "final_total": str(b.final_total),
                "already_paid": str(b.already_paid),
                "balance_due": str(b.balance_due),
                "payment_status": b.payment_status,
            }
            for b in bills
        ]

    # 3. Active catalog categories & starting prices
    categories = db.scalars(
        select(Category)
        .where(Category.is_active.is_(True))
        .order_by(Category.sort_order)
    ).all()
    catalog_summary = [
        {
            "name": c.name,
            "slug": c.slug,
            "subcategories": [
                {"name": s.name, "base_price": str(s.base_price), "unit": s.unit_label}
                for s in c.subcategories
                if s.is_active
            ],
        }
        for c in categories
    ]

    return {
        "user": {"name": user.name, "role": user.role.value},
        "recent_requests": req_summary,
        "recent_bills": bills_summary,
        "service_catalog": catalog_summary,
    }


def generate_ai_chat_reply(
    db: Session, user: User, user_message: str
) -> GeminiChatStructuredOutput:
    if not settings.gemini_api_key:
        return GeminiChatStructuredOutput(
            reply=(
                "AI Assistant is currently in offline mode. You can check your active "
                "requests under the Requests tab or create a new service booking anytime."
            )
        )

    context_data = _build_user_context(db, user)

    # Include last 6 turns of conversation for continuity
    history_rows = db.scalars(
        select(AIChatMessage)
        .where(AIChatMessage.user_id == user.id)
        .order_by(AIChatMessage.id.desc())
        .limit(6)
    ).all()
    history = [
        {"role": row.role, "content": row.content} for row in reversed(history_rows)
    ]

    prompt = f"""
        You are the 24/7 Home Maintenance Helpdesk AI Assistant.
        Answer the user's question clearly, warmly, and concisely using their live account data below.

        Rules:
        1. If they ask about request status, technician assignment, or pending bills, cite exact IDs, statuses, and amounts from User Context.
        2. For urgent safety issues (water leaks, electrical sparks, gas smell), give immediate safe shutoff steps first, then recommend booking an urgent technician.
        3. Never advise dangerous DIY electrical or gas repairs.
        4. If the user needs a service booked, set `suggested_category_slug` strictly to one of the slugs in `service_catalog` and provide a short `suggested_title`. Otherwise keep both null.

        User Context:
        {json.dumps(context_data, indent=2)}

        Recent Conversation:
        {json.dumps(history, indent=2)}

        Current User Message:
        {user_message}
    """

    try:
        client = genai.Client(api_key=settings.gemini_api_key.get_secret_value())
        response = client.models.generate_content(
            model=settings.ai_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=GeminiChatStructuredOutput,
                temperature=0.3,
            ),
        )
        if response.text:
            parsed = GeminiChatStructuredOutput.model_validate_json(response.text)
            valid_slugs = {c["slug"] for c in context_data["service_catalog"]}
            if parsed.suggested_category_slug not in valid_slugs:
                parsed.suggested_category_slug = None
            return parsed
    except Exception as exc:
        print(f"[AI Chatbot Fallback] Gemini error: {exc}")

    return GeminiChatStructuredOutput(
        reply=(
            "I couldn't process that right now, but I'm here to help with service bookings, "
            "request tracking, and bill questions. Please try asking again in a moment."
        )
    )
