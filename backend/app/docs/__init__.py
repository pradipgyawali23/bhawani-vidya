"""OpenAPI navigation and operation labels, independent of endpoint logic."""

from pathlib import Path

from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

HERE = Path(__file__).parent
GROUPS = {
    "Academics": ("School","Class records, teaching and school accounts."),
    "Teachers": ("School", "Private teacher planners"),
    "Parents": ("Parent portal","Family records and private school messages."),
    "Students": ("Student portal","Private academic records and school messages."),
    "Authentication": (
        "Staff access",
        "Sign in, check your current session or sign out. Sign in here before testing protected requests.",
    ),
    "Users": ("Staff access", "Administrators can create accounts and manage staff roles."),
    "School profile": (
        "Public website",
        "Read published pages, school settings, staff profiles and banner images.",
    ),
    "Notices": ("Public website", "Find announcements, results and exam routines."),
    "News and events": ("Public website", "Browse school news and scheduled events."),
    "Gallery": ("Public website", "Explore published photo albums and their captions."),
    "Downloads": ("Public website", "Find documents and retrieve published attachments."),
    "Enquiries": (
        "Public website",
        "Submit a message, admission enquiry or application to the school office.",
    ),
    "Alumni": (
        "Public website",
        "Register privately with a year such as 2080 BS or 2023 AD. Contact consent is required.",
    ),
    "Dashboard": ("Staff tools", "Review publication totals, recent enquiries and notice engagement."),
    "Publishing": (
        "Staff tools",
        "Manage drafts, scheduled posts and published content. Deleting a post moves it to the bin.",
    ),
    "Media": ("Staff tools", "Stage an upload or preview a private thumbnail before publishing."),
    "Inbox": (
        "Staff tools",
        "Review private submissions, update notes and send replies. Email actions may deliver real messages.",
    ),
    "Settings": ("Staff tools", "Administrators can update site metadata and demo visibility."),
    "Activity": ("Staff tools", "Review the latest staff actions in the audit log."),
    "Recycle bin": ("Staff tools", "Restore posts and enquiries within the 30-day retention period."),
    "System": ("Operations", "Check whether the application can reach PostgreSQL."),
}

# Methods are explicit because a single URL can serve both public and staff operations.
ENDPOINTS = {
    "admin/theme": ("Settings", "Publish or reset website and portal colors"),
    "teacher/office": ("Teachers", "Read my office records"),
    "teacher/messages": ("Teachers", "Message the school office"),
    "teacher/leave": ("Teachers", "Request leave"),
    "admin/teachers/{uid}/office": ("Teachers", "Review teacher records"),
    "admin/teachers/{uid}/messages": ("Teachers", "Reply to a teacher"),
    "admin/teachers/{uid}/salary": ("Teachers", "Publish salary statement"),
    "admin/teachers/{uid}/leave/{entry}": ("Teachers", "Review a leave request"),
    "teacher/me": ("Teachers", "Read my planner", "Save my planner"),
    "parent/me": ("Parents","Read my linked children"),
    "parent/messages": ("Parents","Message the school"),
    "admin/parents/{uid}": ("Parents","Read links and messages"),
    "admin/parents/{uid}/children/{child}": ("Parents","Update family link"),
    "admin/parents/{uid}/messages": ("Parents","Reply to parent"),
    "student/me": ("Students","Read my student record"),
    "student/messages": ("Students","Write to the school"),
    "admin/students/{uid}": ("Students","Read student record","Update student record"),
    "admin/students/{uid}/messages": ("Students","Reply to a student"),
    "auth/me": ("Authentication", "Read current session"),
    "academics/office": ("Academics", "Academic register"),
    "academics/year": ("Academics", "Activate academic year"),
    "academics/class": ("Academics", "Create class section"),
    "academics/course": ("Academics", "Assign teacher"),
    "academics/enroll": ("Academics", "Enroll student"),
    "academics/import/{group}": ("Academics", "Import roster"),
    "academics/promote": ("Academics", "Promote students"),
    "academics/ledger": ("Academics", "Record payment or loan"),
    "academics/teaching": ("Academics", "Teaching register"),
    "academics/entry": ("Academics", "Publish classroom entry"),
    "academics/answer/{entry}": ("Academics", "Submit assignment"),
    "academics/feedback/{entry}/{enrollment}": ("Academics", "Review submission"),
    "academics/family": ("Academics", "Family communication"),
    "academics/leave/{note}/{decision}": ("Academics", "Review leave request"),
    "academics/fees/{group}": ("Academics", "Set tuition"),
    "academics/award/{enrollment}": ("Academics", "Set scholarship"),
    "academics/invoice/{group}": ("Academics", "Generate monthly charges"),
    "academics/payroll": ("Academics", "Record payroll"),
    "academics/payslips": ("Academics", "Teacher payslips"),
    "auth/forgot": ("Authentication", "Request a password reset code"),
    "auth/reset": ("Authentication", "Redeem a password reset code"),
    "auth/login": ("Authentication", "Sign in to the staff portal"),
    "auth/logout": ("Authentication", "End current session"),
    "admin/users": ("Users", "List staff accounts", "Create a staff account"),
    "admin/users/{user_id}": ("Users", "Update account and permissions"),
    "messages": ("Enquiries", "Send a contact message"),
    "enquiries": ("Enquiries", "Submit an admission enquiry"),
    "apply": ("Enquiries", "Submit a form by category"),
    "alumni": ("Alumni", "Register a former student"),
    "submissions": ("Inbox", "List private submissions"),
    "admin/inbox": ("Inbox", "Open the staff inbox"),
    "submissions/{id}/file": ("Inbox", "Download a private attachment"),
    "submissions/{id}": ("Inbox", "Update review status and notes", "Move an enquiry to the bin"),
    "submissions/{id}/reply": ("Inbox", "Send an email reply"),
    "admin/outgoing/{mail_id}/retry": ("Inbox", "Retry an undelivered email"),
    "admin/media": ("Media", "Upload an image or PDF"),
    "admin/media/{file_id}/thumb": ("Media", "Preview an uploaded image"),
    "media/{file_id}": ("Downloads", "Retrieve a published file"),
    "settings/public": ("School profile", "Read website metadata"),
    "admin/settings": ("Settings", "Update website metadata"),
    "admin/demo": ("Settings", "Change demo visibility"),
    "admin/stats": ("Dashboard", "Read dashboard statistics"),
    "admin/activity": ("Activity", "List recent staff actions"),
    "admin/bin": ("Recycle bin", "List recoverable items"),
    "admin/bin/{kind}/{record_id}/restore": ("Recycle bin", "Restore a deleted item"),
    "posts": ("School profile", "List published posts"),
    "admin/posts": ("Publishing", "List all posts and drafts", "Create a post"),
    "pages/{slug}": ("School profile", "Read a school page"),
    "staff": ("School profile", "List staff profiles"),
    "banners": ("School profile", "List published banners"),
    "posts/{id}": ("Publishing", "Edit a post", "Move a post to the bin"),
    "downloads": ("Downloads", "Search school documents"),
    "albums": ("Gallery", "Browse photo albums"),
    "news": ("News and events", "Search news and events"),
    "notices": ("Notices", "Search school notices"),
    "albums/{slug}": ("Gallery", "View album photos"),
    "news/{slug}": ("News and events", "Read a news item or event"),
    "notices/{slug}": ("Notices", "Read a notice"),
    "notices/{slug}/view": ("Notices", "Record a notice view"),
    "/rss.xml": ("Notices", "Read the RSS feed"),
}


def describe(router):
    for route in router.routes:
        key = route.path.removeprefix("/api/")
        if key == "posts" and "POST" in route.methods:
            key = "admin/posts"
        if key == "admin/posts/{id}":
            key = "posts/{id}"
        group, summary, *alternate = ENDPOINTS[key]
        route.tags = [group]
        route.summary = alternate[0] if alternate and route.methods & {"POST", "DELETE", "PUT"} else summary


def configure_docs(app):
    app.openapi_tags = [
        {"name": name, "description": description, "x-section": section}
        for name, (section, description) in GROUPS.items()
    ]
    app.mount("/docs-assets", StaticFiles(directory=HERE / "static"), name="docs-assets")

    @app.get("/docs", include_in_schema=False)
    def documentation():
        return FileResponse(HERE / "index.html")
