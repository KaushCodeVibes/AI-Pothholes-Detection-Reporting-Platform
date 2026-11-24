"""
Operator & Senior Operator Management Router
AI Pothole Detection & Government Escalation Platform — Phase 8
"""
from typing import Optional, Tuple
from fastapi import APIRouter, Depends, Query, status

from src.api.dependencies import get_repository, pagination_params
from src.api.exceptions import NotFoundError, ConflictError, BadRequestError
from src.api.schemas.common import PaginatedResponse
from src.api.schemas.operator import (
    OperatorCreate,
    OperatorUpdate,
    OperatorResponse,
    SeniorOperatorUpdate,
)
from src.database.repository import PotholeRepository

router = APIRouter(prefix="/operators", tags=["Operators"])


@router.get("", response_model=PaginatedResponse[OperatorResponse])
def list_operators(
    role: Optional[str] = Query(None, description="Filter by role: OPERATOR or SENIOR_OPERATOR"),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    search: Optional[str] = Query(None, description="Search by name, email, designation, or department"),
    pagination: Tuple[int, int] = Depends(pagination_params),
    repo: PotholeRepository = Depends(get_repository),
):
    """List registered operators with optional filters and pagination."""
    limit, offset = pagination
    operators, total = repo.list_operators(
        role=role, is_active=is_active, search=search, limit=limit, offset=offset
    )
    items = [OperatorResponse.from_orm_model(op) for op in operators]
    return PaginatedResponse[OperatorResponse](items=items, total=total, limit=limit, offset=offset)


@router.post("", response_model=OperatorResponse, status_code=status.HTTP_201_CREATED)
def create_operator(
    payload: OperatorCreate,
    repo: PotholeRepository = Depends(get_repository),
):
    """Manually register a new field or senior operator."""
    existing_id = repo.get_operator_by_id(payload.operator_id)
    if existing_id:
        raise ConflictError(f"Operator with ID '{payload.operator_id}' already exists.")

    existing_email = repo.get_operator_by_email(payload.email)
    if existing_email:
        raise ConflictError(f"Operator with email '{payload.email}' already exists.")

    try:
        op = repo.create_operator(
            operator_id=payload.operator_id,
            name=payload.name,
            email=payload.email,
            phone=payload.phone,
            designation=payload.designation,
            role=payload.role,
            is_active=payload.is_active,
            is_senior=(payload.role.upper() == "SENIOR_OPERATOR"),
            department=payload.department,
            jurisdiction=payload.jurisdiction,
            assigned_locations=payload.assigned_locations,
        )
        return OperatorResponse.from_orm_model(op)
    except ValueError as e:
        raise ConflictError(str(e))


@router.get("/senior", response_model=OperatorResponse)
def get_senior_operator(
    repo: PotholeRepository = Depends(get_repository),
):
    """Retrieve the designated Senior Operator for Level 2 escalations."""
    op = repo.get_senior_operator()
    if not op:
        raise NotFoundError("No designated active Senior Operator found in database.")
    return OperatorResponse.from_orm_model(op)


@router.put("/senior", response_model=OperatorResponse)
def update_senior_operator(
    payload: SeniorOperatorUpdate,
    repo: PotholeRepository = Depends(get_repository),
):
    """Update details for the designated Senior Operator."""
    op = repo.get_senior_operator()
    if not op:
        # Create one if missing
        try:
            created = repo.create_operator(
                operator_id="OP_SENIOR_GSV_01",
                name=payload.name,
                email=payload.email,
                phone=payload.phone,
                designation=payload.designation,
                role="SENIOR_OPERATOR",
                is_active=True,
                is_senior=True,
                department=payload.department or "Municipal Grievance Escalations",
            )
            return OperatorResponse.from_orm_model(created)
        except ValueError as e:
            raise ConflictError(str(e))

    try:
        updated = repo.update_operator(
            operator_id_str=op.operator_id,
            name=payload.name,
            email=payload.email,
            phone=payload.phone,
            designation=payload.designation,
            department=payload.department,
            is_senior=True,
            role="SENIOR_OPERATOR",
        )
        return OperatorResponse.from_orm_model(updated)
    except ValueError as e:
        raise ConflictError(str(e))


@router.get("/{operator_id}", response_model=OperatorResponse)
def get_operator(
    operator_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """Retrieve an operator by their unique ID."""
    op = repo.get_operator_by_id(operator_id)
    if not op:
        raise NotFoundError(f"Operator '{operator_id}' not found.")
    return OperatorResponse.from_orm_model(op)


@router.put("/{operator_id}", response_model=OperatorResponse)
def update_operator(
    operator_id: str,
    payload: OperatorUpdate,
    repo: PotholeRepository = Depends(get_repository),
):
    """Update an operator's profile, contact details, or location mapping."""
    op = repo.get_operator_by_id(operator_id)
    if not op:
        raise NotFoundError(f"Operator '{operator_id}' not found.")

    try:
        updated = repo.update_operator(
            operator_id_str=operator_id,
            name=payload.name,
            email=payload.email,
            phone=payload.phone,
            designation=payload.designation,
            role=payload.role,
            is_active=payload.is_active,
            is_senior=payload.is_senior,
            department=payload.department,
            jurisdiction=payload.jurisdiction,
            assigned_locations=payload.assigned_locations,
        )
        return OperatorResponse.from_orm_model(updated)
    except ValueError as e:
        raise ConflictError(str(e))


@router.delete("/{operator_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_operator(
    operator_id: str,
    repo: PotholeRepository = Depends(get_repository),
):
    """Safely delete an operator after verifying relationships."""
    op = repo.get_operator_by_id(operator_id)
    if not op:
        raise NotFoundError(f"Operator '{operator_id}' not found.")

    try:
        repo.delete_operator(operator_id)
        return None
    except ValueError as e:
        raise BadRequestError(str(e))
