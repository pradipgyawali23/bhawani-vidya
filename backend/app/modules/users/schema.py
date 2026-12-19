from typing import Literal

from pydantic import Field, SecretStr, field_validator

from ...utils.fields import Record, valid_email


class Account(Record):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(max_length=150)
    role: Literal["admin", "editor", "student", "teacher", "parent"]
    active: bool = True
    password: SecretStr | None = None

    @field_validator("email")
    @classmethod
    def check_email(cls, value):
        if not valid_email(value):
            raise ValueError("Enter a valid email address.")
        return value.lower()
