from pydantic import Field

from ...utils.fields import Record


class Settings(Record):
    site_title: str = Field(min_length=3, max_length=110)
    description: str = Field(min_length=10, max_length=260)
