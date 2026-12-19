from typing import Annotated, Literal

from pydantic import Field, model_validator
from ...utils.fields import Record

Label = Annotated[str, Field(min_length=1, max_length=160)]


class Entry(Record):
    label: Label
    value: str = Field(max_length=500)


class Subject(Record):
    label: Label
    value: float | None = Field(None, ge=0, le=100)


class Month(Record):
    label: str = Field(min_length=1, max_length=24)
    value: float = Field(ge=0, le=100)


class Task(Record):
    label: Label
    value: Literal["Pending", "Submitted", "Reviewed"]


class StudentRecord(Record):
    revision: int = Field(ge=0)
    grade: str = Field("", max_length=18)
    section: str = Field("", max_length=18)
    roll: str = Field("", max_length=18)
    session: str = Field("", max_length=24)
    present: int | None = Field(None, ge=0, le=366)
    days: int | None = Field(None, ge=0, le=366)
    gpa: float | None = Field(None, ge=0, le=4)
    monthly: list[Month] = Field(default_factory=list, max_length=12)
    subjects: list[Subject] = Field(default_factory=list, max_length=40)
    routine: list[Entry] = Field(default_factory=list, max_length=80)
    assignments: list[Task] = Field(default_factory=list, max_length=200)
    exams: list[Entry] = Field(default_factory=list, max_length=80)
    library: list[Entry] = Field(default_factory=list, max_length=100)
    charges: int | None = Field(None, ge=0, le=100000000)
    paid: int | None = Field(None, ge=0, le=100000000)

    @model_validator(mode="after")
    def totals(self):
        if len({m.label.strip().casefold() for m in self.monthly}) != len(self.monthly):
            raise ValueError("Enter each attendance month once.")
        if (self.present is None) != (self.days is None) or (self.present or 0) > (
            self.days or 0
        ):
            raise ValueError(
                "Enter both attendance counts. Present days cannot exceed class days."
            )
        if (self.paid or 0) > (self.charges or 0):
            raise ValueError("Payments cannot exceed charges.")
        return self


class Message(Record):
    body: str = Field(min_length=1, max_length=2000)
