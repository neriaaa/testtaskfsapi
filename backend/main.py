from fastapi import FastAPI, Depends, HTTPException, Query, status
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional
from sqlalchemy import or_, desc, asc

import models, schemas, database
from models import StatusEnum, PriorityEnum

models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="Tickets API")
security = HTTPBasic()

# Настройки CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Проверка админа
def get_current_admin(credentials: HTTPBasicCredentials = Depends(security)):
    if credentials.username != "admin" or credentials.password != "admin":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверные учетные данные админа",
            headers={"WWW-Authenticate": "Basic"},
        )
    return credentials.username

@app.post("/tickets/", response_model=schemas.TicketResponse)
def create_ticket(ticket: schemas.TicketCreate, db: Session = Depends(database.get_db)):
    # Для Pydantic V2 используем model_dump() вместо dict()
    db_ticket = models.Ticket(**ticket.model_dump())
    db.add(db_ticket)
    db.commit()
    db.refresh(db_ticket)
    return db_ticket

@app.get("/tickets/", response_model=List[schemas.TicketResponse])
def get_tickets(
    skip: int = 0,
    limit: int = 10,
    status: Optional[StatusEnum] = None,
    priority: Optional[PriorityEnum] = None,
    search: Optional[str] = None,
    sort_by: Optional[str] = Query("created_at", pattern="^(created_at|priority)$"),
    sort_order: Optional[str] = Query("desc", pattern="^(asc|desc)$"),
    db: Session = Depends(database.get_db)
):
    query = db.query(models.Ticket)

    # Фильтрация
    if status:
        query = query.filter(models.Ticket.status == status)
    if priority:
        query = query.filter(models.Ticket.priority == priority)
    
    # Поиск по title и description
    if search:
        query = query.filter(
            or_(
                models.Ticket.title.ilike(f"%{search}%"),
                models.Ticket.description.ilike(f"%{search}%")
            )
        )

    # Сортировка
    if sort_by == "created_at":
        order_col = models.Ticket.created_at
    else:
        order_col = models.Ticket.priority

    if sort_order == "desc":
        query = query.order_by(desc(order_col))
    else:
        query = query.order_by(asc(order_col))

    # Пагинация
    tickets = query.offset(skip).limit(limit).all()
    return tickets

@app.patch("/tickets/{ticket_id}/status", response_model=schemas.TicketResponse)
def update_ticket_status(ticket_id: int, status_update: schemas.TicketUpdateStatus, db: Session = Depends(database.get_db)):
    ticket = db.query(models.Ticket).filter(models.Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Заявка не найдена")

    # Бизнес-правило: Заявку в статусе done нельзя редактировать
    if ticket.status == StatusEnum.done:
        raise HTTPException(status_code=400, detail="Нельзя изменять заявку в статусе done")
    
    ticket.status = status_update.status
    db.commit()
    db.refresh(ticket)
    return ticket

@app.delete("/tickets/{ticket_id}")
def delete_ticket(ticket_id: int, db: Session = Depends(database.get_db), admin: str = Depends(get_current_admin)):
    ticket = db.query(models.Ticket).filter(models.Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Заявка не найдена")

    # Бизнес-правило: Заявку в статусе done нельзя удалять
    if ticket.status == StatusEnum.done:
        raise HTTPException(status_code=400, detail="Нельзя удалять заявку в статусе done")

    db.delete(ticket)
    db.commit()
    return {"detail": "Заявка успешно удалена"}