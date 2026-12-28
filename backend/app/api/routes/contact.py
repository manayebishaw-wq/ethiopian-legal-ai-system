"""Public contact inquiry endpoint persisted via audit log."""

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import client_ip, get_db, get_optional_user
from app.models.orm import User
from app.models.schemas import MessageResponse
from app.services.audit import record_audit_log

router = APIRouter()


class ContactRequest(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=320)
    subject: str = Field(min_length=3, max_length=200)
    message: str = Field(min_length=10, max_length=3000)


@router.post("", response_model=MessageResponse)
def submit_contact(
    body: ContactRequest,
    request: Request,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    record_audit_log(
        db,
        actor_user_id=user.id if user else None,
        action="contact.submit",
        resource_type="contact_message",
        details={
            "name": body.name.strip(),
            "email": body.email.strip().lower(),
            "subject": body.subject.strip(),
            "message_preview": body.message.strip()[:500],
        },
        ip_address=client_ip(request),
        commit=True,
    )
    return MessageResponse(
        message="Thank you for contacting the Ethiopian Legal Intelligence platform. Your inquiry has been logged."
    )
