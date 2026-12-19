from fastapi import APIRouter, Depends
from psycopg.types.json import Jsonb
from pydantic import Field, model_validator
from typing import Annotated

from ...core.dependencies import administrator
from ...database.session import connect
from ...utils.fields import Record
from ..audit.service import audit

router = APIRouter()
Color = Annotated[str, Field(pattern=r"^#[0-9a-fA-F]{6}$")]


def luminance(color):
    channels = [int(color[i:i+2], 16) / 255 for i in (1, 3, 5)]
    linear = [v/12.92 if v <= 0.04045 else ((v+0.055)/1.055)**2.4 for v in channels]
    return sum(v*w for v, w in zip(linear, (0.2126, 0.7152, 0.0722)))


class Palette(Record):
    primary: Color
    secondary: Color
    tertiary: Color
    sidebar: Color
    page: Color
    surface: Color
    ink: Color

    @model_validator(mode="after")
    def readable(self):
        for bg in (self.surface, self.page):
            a, b = sorted((luminance(self.ink), luminance(bg)))
            if (b + 0.05) / (a + 0.05) < 4.5:
                raise ValueError("Increase text contrast against the page and surface.")
        return self


class ThemeUpdate(Record):
    theme: Palette | None


@router.put("/api/admin/theme")
def publish(data: ThemeUpdate, actor=Depends(administrator)):
    with connect() as db:
        palette = Jsonb(data.theme.model_dump()) if data.theme else None
        db.execute("UPDATE preview_settings SET theme=%s", (palette,))
        audit(db, actor, "Published" if data.theme else "Reset", "Website theme")
    return data

