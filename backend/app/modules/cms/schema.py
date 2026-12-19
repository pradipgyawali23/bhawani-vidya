from datetime import date
from typing import Literal
from uuid import UUID

from pydantic import (
    AwareDatetime,
    Field,
    HttpUrl,
    model_validator,
)

from ...utils.fields import Record, valid_email


class Details(Record):
    titleNe: str = Field(default="", max_length=160)
    bodyNe: str = Field(default="", max_length=6000)
    level: Literal["Basic", "Secondary", "+2", "Other"] = "Other"
    category: Literal["General", "Exam", "Result", "Admission", "Holiday"] = "General"
    pinned: bool = False


class FileRef(Record):
    id: UUID
    alt: str = Field(default="", max_length=240)
    caption: str = Field(default="", max_length=360)


class Post(Record):
    section: Literal[
        "Notices",
        "News",
        "Programs",
        "Clubs",
        "Alumni",
        "Achievements",
        "Scholarships",
        "Gallery",
        "Career",
        "Downloads",
        "Useful links",
        "Social share",
        "About",
        "Admissions",
        "Contact",
        "Event",
        "Exam",
        "Holiday",
        "Term date",
        "Vision",
        "Mission",
        "Principal message",
        "School email",
        "Committee",
        "Staff",
        "Welcome",
        "Calendar PDF",
        "Banner",
        "History",
        "School phone",
        "Office hours",
        "Social link",
        "Education subjects",
        "Management subjects",
    ]
    title: str = Field(min_length=1, max_length=160)
    body: str = Field(max_length=6000, default="")
    link: HttpUrl | None = None
    event_date: date | None = None
    details: Details = Field(default_factory=Details)
    status: Literal["published", "scheduled", "draft"] = "published"
    publish_at: AwareDatetime | None = None
    files: list[FileRef] | None = Field(default=None, max_length=24)

    @model_validator(mode="after")
    def check_fields(self):
        dated = self.section in {"Event", "Exam", "Holiday", "Term date"}
        if dated != (self.event_date is not None):
            raise ValueError("Only calendar entries require a date")
        if self.status == "scheduled" and not self.publish_at:
            raise ValueError("Choose a publication time")
        if self.files and len({f.id for f in self.files}) != len(self.files):
            raise ValueError("Duplicate file")
        if self.section in {"Gallery", "Downloads"} and not (self.files or self.link):
            raise ValueError("Add a file or web link")
        if self.section == "School email" and not valid_email(self.title):
            raise ValueError("Enter the school email in the title")
        if self.section == "Social link" and not self.link:
            raise ValueError("A social link is required")
        if self.section in {"Calendar PDF", "Banner"} and not (self.link or self.files):
            raise ValueError("Add a file or a link")
        if (
            self.section in {"Calendar PDF", "Banner", "Staff", "Principal message"}
            and len(self.files or []) > 1
        ):
            raise ValueError("Choose one file for this section")
        if self.section in {"Vision", "Mission", "Principal message", "Welcome"} and not self.body:
            raise ValueError("Message text is required")
        return self
