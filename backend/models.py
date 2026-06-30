from sqlalchemy import Column, Integer, String, Enum, DateTime
from datetime import datetime, timezone
import enum
from database import Base

class StatusEnum(str, enum.Enum):
    new = "new"
    in_progress = "in progress"
    done = "done"

class PriorityEnum(str, enum.Enum):
    low = "low"
    normal = "normal"
    high = "high"

class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(120), nullable=False)
    description = Column(String(1000), nullable=True)
    status = Column(Enum(StatusEnum), default=StatusEnum.new)
    priority = Column(Enum(PriorityEnum), default=PriorityEnum.normal)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))