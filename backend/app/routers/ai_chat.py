from fastapi import APIRouter, Depends, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models import AIChatMessage, User
from app.schemas.ai_chat import AIChatMessageRead, AIChatSend
from app.services.ai_chatbot import generate_ai_chat_reply

router = APIRouter(prefix="/ai/chat", tags=["ai chatbot"])


@router.get("get_chat_history", response_model=list[AIChatMessageRead])
def get_chat_history(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    return db.scalars(
        select(AIChatMessage)
        .where(AIChatMessage.user_id == user.id)
        .order_by(AIChatMessage.id.asc())
        .limit(50)
    ).all


@router.post(
    "send_chat_message",
    response_model=list[AIChatMessageRead],
    status_code=status.HTTP_201_CREATED,
)
def send_chat_message(
    data: AIChatSend,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_msg = AIChatMessage(user_id=user.id, role="user", content=data.message)
    db.add(user_msg)
    db.flush()

    ai_result = generate_ai_chat_reply(db, user, data.message)

    assistant_msg = AIChatMessage(
        user_id=user.id,
        role="assistant",
        content=ai_result.reply,
        suggested_category_slug=ai_result.suggested_category_slug,
        suggested_title=ai_result.suggested_title,
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)

    return [user_msg, assistant_msg]


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def clear_chat_history(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.execute(delete(AIChatMessage).where(AIChatMessage.user_id == user.id))
    db.commit()
