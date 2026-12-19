import re

from pydantic import (
    BaseModel,
    ConfigDict,
)


def valid_email(value):
    return bool(re.fullmatch(r"[\w.+%-]+@[\w.-]+\.[a-zA-Z]{2,}", value, re.ASCII))


class Record(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
