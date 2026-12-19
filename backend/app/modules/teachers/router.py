from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from psycopg.types.json import Jsonb
from pydantic import Field, model_validator

from ...core.dependencies import identity
from ...database.session import query
from ...utils.fields import Record

router = APIRouter()


class Group(Record):
    name: str = Field(min_length=1, max_length=60)
    subject: str = Field(min_length=1, max_length=80)
    size: int = Field(ge=1, le=1000)
    time: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    days: list[int] = Field(min_length=1, max_length=7)
    baseline: float | None = Field(None, ge=0, le=100)


class Entry(Record):
    kind: Literal["Attendance", "Assignments", "Marks & Results", "Study Materials",
                  "Lesson Plans", "Examinations", "Students", "Tasks"]
    group: str = Field(min_length=1, max_length=60)
    day: date
    title: str = Field(min_length=1, max_length=160)
    value: int = Field(0, ge=0, le=1000)
    notes: str = Field("", max_length=50000)
    done: bool = False


class Planner(Record):
    revision: int = Field(ge=0)
    department: str = Field("", max_length=80)
    session: str = Field("", max_length=30)
    classes: list[Group] = Field(default_factory=list, max_length=60)
    entries: list[Entry] = Field(default_factory=list, max_length=2000)

    @model_validator(mode="after")
    def validate_entries(self):
        groups = {g.name: g.size for g in self.classes}
        if len(groups) != len(self.classes):
            raise ValueError("Use a unique class name.")
        for group in self.classes:
            if not set(group.days) <= set(range(7)):
                raise ValueError("Invalid weekday.")
        for entry in self.entries:
            if entry.group not in groups:
                raise ValueError("Choose a class in your planner.")
            if entry.kind in ("Attendance", "Assignments") and entry.value > groups[entry.group]:
                raise ValueError("Count exceeds class size.")
            if entry.kind == "Marks & Results" and entry.value > 100:
                raise ValueError("Marks must be between 0 and 100.")
        if sum(len(e.notes.encode()) for e in self.entries) > 2000000:
            raise ValueError("Planner notes exceed 2 MB.")
        return self


def teacher(actor=Depends(identity)):
    if not actor or actor["role"] != "teacher":
        raise HTTPException(403 if actor else 401, "Teacher login required.")
    return actor["id"]


@router.get("/api/teacher/me")
def read(uid=Depends(teacher)):
    rows = query("SELECT data,revision FROM teacher_planners WHERE user_id=%s", (uid,))
    if not rows:
        return Planner(revision=0)
    return {**rows[0]["data"], "revision": rows[0]["revision"]}


@router.put("/api/teacher/me")
def save(planner: Planner, uid=Depends(teacher)):
    rows = query(
        """INSERT INTO teacher_planners(user_id,revision,data)
        VALUES (%s,1,%s) ON CONFLICT(user_id) DO UPDATE
        SET revision=teacher_planners.revision+1,data=excluded.data
        WHERE teacher_planners.revision=%s RETURNING revision""",
        (uid, Jsonb(planner.model_dump(mode="json", exclude={"revision"})), planner.revision),
    )
    if not rows:
        raise HTTPException(409, "Planner changed in another tab. Refresh before saving.")
    return rows[0]
