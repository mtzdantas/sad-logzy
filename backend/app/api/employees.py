from __future__ import annotations

from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Response

from app.api.deps import get_store
from app.api.schemas import Employee, EmployeeCreate
from app.storage.json_store import JsonStore

router = APIRouter(prefix="/employees", tags=["employees"])


@router.get("", response_model=list[Employee])
def list_employees(store: JsonStore = Depends(get_store)) -> list[Employee]:
    data = store.read("employees.json", default=[])
    return [Employee.model_validate(item) for item in data]


@router.post("", response_model=Employee, status_code=201)
def create_employee(payload: EmployeeCreate, store: JsonStore = Depends(get_store)) -> Employee:
    employees = store.read("employees.json", default=[])
    employee = Employee(id=str(uuid4()), **payload.model_dump())
    employees.append(employee.model_dump())
    store.write("employees.json", employees)
    return employee


@router.put("/{employee_id}", response_model=Employee)
def update_employee(employee_id: str, payload: EmployeeCreate, store: JsonStore = Depends(get_store)) -> Employee:
    employees = store.read("employees.json", default=[])
    for i, item in enumerate(employees):
        if item.get("id") == employee_id:
            updated = Employee(id=employee_id, **payload.model_dump())
            employees[i] = updated.model_dump()
            store.write("employees.json", employees)
            return updated
    raise HTTPException(status_code=404, detail="Employee not found")


@router.delete("/{employee_id}", status_code=204, response_class=Response)
def delete_employee(employee_id: str, store: JsonStore = Depends(get_store)) -> Response:
    employees = store.read("employees.json", default=[])
    filtered = [e for e in employees if e.get("id") != employee_id]
    if len(filtered) == len(employees):
        raise HTTPException(status_code=404, detail="Employee not found")
    store.write("employees.json", filtered)

    today = store.read("deliveries_today.json", default={"employee_ids": []})
    today["employee_ids"] = [eid for eid in today.get("employee_ids", []) if eid != employee_id]
    store.write("deliveries_today.json", today)

    return Response(status_code=204)
