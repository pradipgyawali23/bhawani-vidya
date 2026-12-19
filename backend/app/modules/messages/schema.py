import re
from typing import Literal

from pydantic import (
    Field,
    model_validator,
)

from ...utils.fields import Record, valid_email


class Review(Record):
    status: Literal["new", "seen", "replied"]
    note: str = Field(default="", max_length=2000)


class Reply(Record):
    body: str = Field(min_length=2, max_length=5000)


class Submission(Record):
    category: Literal["Admissions", "Career", "Contact", "Alumni"]
    name: str = Field(min_length=2, max_length=120)
    contact: str = Field(min_length=5, max_length=150)
    message: str = Field(min_length=2, max_length=3000)
    batch: str = Field(default="", max_length=7)
    consent: bool = False
    parent_name: str = Field(default="", max_length=120)
    grade: int | None = Field(default=None, ge=1, le=12)
    email: str = Field(default="", max_length=150)
    subject: str = Field(default="", max_length=150)

    @model_validator(mode="after")
    def contact_format(self):
        phone = re.fullmatch(r"\+?\d{7,15}", re.sub(r"[ ()-]", "", self.contact))
        if not (valid_email(self.contact) or phone) or (self.email and not valid_email(self.email)):
            raise ValueError("Enter a phone number or email")
        if self.category == "Alumni":
            if not self.consent or not re.fullmatch(r"[12][0-9]{3} (AD|BS)", self.batch):
                raise ValueError("Give a school year and permission to contact you")
            from datetime import datetime, timedelta, timezone

            import nepali_datetime

            today = datetime.now(timezone(timedelta(hours=5, minutes=45))).date()
            year = int(self.batch[:4])
            latest = (
                today.year
                if self.batch.endswith("AD")
                else nepali_datetime.date.from_datetime_date(today).year
            )
            if year > latest or year < latest - 110:
                raise ValueError("Check the school year")
        if self.category == "Admissions" and (not phone or len(self.parent_name) < 2 or not self.grade):
            raise ValueError("Enter the grade, guardian and phone number")
        return self
