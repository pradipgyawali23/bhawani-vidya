from .audit.router import router as audit_router
from .auth.router import router as auth_router
from .bin.router import router as bin_router
from .cms.router import router as cms_router
from .media.router import router as media_router
from .messages.router import router as messages_router
from .publications.router import router as publications_router
from .reports.router import router as reports_router
from .settings.router import router as settings_router
from .students.parents import router as parent_router
from .students.router import router as students_router
from .users.router import router as users_router

from .teachers.router import router as teacher_router

from .teachers.office import router as office_router

from .settings.theme import router as theme_router

routers = (
    theme_router,
    office_router,
    teacher_router,
    auth_router,
    users_router,
    students_router,
    parent_router,
    messages_router,
    media_router,
    settings_router,
    reports_router,
    audit_router,
    bin_router,
    cms_router,
    publications_router,
)
