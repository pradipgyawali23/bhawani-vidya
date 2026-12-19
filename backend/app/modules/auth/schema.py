from typing import Literal

from pydantic import Field, SecretStr

from ...utils.fields import Record


class Login(Record):
    portal: Literal["admin", "student", "teacher", "parent"] | None = None
    email: str = Field(default="", max_length=150)
    password: SecretStr = Field(min_length=1, max_length=256)
