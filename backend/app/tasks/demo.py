"""Load a reversible local showcase with python -m backend.demo.

Use --hide to take it offline or --remove to delete only demo-tagged posts.
"""

import argparse
import json
from datetime import datetime, timedelta
from io import BytesIO
from pathlib import Path

import run

from ..database.init_db import initialize
from ..database.session import connect
from ..modules.cms.schema import Details
from ..services.calendar import NEPAL
from ..services.storage import prepare, store

ROOT = Path(__file__).resolve().parents[2]
SCHOOL = "Shree Bhawani Vidyapeeth Secondary School"
IMAGES = {
    "campus": (
        ROOT.parent / "frontend/public/assembly.png",
        "Morning assembly outside the school building",
        "CollegeNP · Morning assembly",
    ),
    "gate": (
        ROOT / "demo_assets/gate.jpg",
        "The school entrance framed by trees and hills",
        "Radio Parbat · Archive, 2016",
    ),
    "quiz": (
        ROOT / "demo_assets/quiz.jpg",
        "Quiz teams in the school courtyard",
        "Lokatantra Online · Archive, 2024",
    ),
}


def document(title, intro, headings, rows):
    from reportlab.lib.colors import HexColor
    from reportlab.pdfgen.canvas import Canvas

    out = BytesIO()
    c = Canvas(out, pagesize=(595, 842))
    c.setTitle("DEMO - " + title)

    def box(x, y, w, h, color):
        c.setFillColor(HexColor(color))
        c.rect(x, y, w, h, stroke=0, fill=1)

    def line(x, y, size, copy, color="#0b294c", face="Helvetica"):
        c.setFillColor(HexColor(color))
        c.setFont(face, size)
        assert x + c.stringWidth(copy, face, size) <= 564, copy
        c.drawString(x, y, copy)

    box(0, 698, 595, 144, "#09274a")
    box(0, 694, 595, 4, "#ffca54")
    line(42, 790, 11, SCHOOL, "#ffffff", "Helvetica-Bold")
    line(42, 766, 10, "KHANIGAUN   /   PHALEWAS-5   /   PARBAT", "#c6d7ed")
    line(
        42,
        725,
        12,
        "DEMO     /     SAMPLE ONLY     /     NOT AN OFFICIAL NOTICE",
        "#ffca54",
        "Helvetica-Bold",
    )
    line(42, 630, 28, title, face="Times-Bold")
    line(42, 602, 12, intro)
    box(42, 530, 511, 36, "#124d89")
    for x, h in zip((56, 207, 396), headings):
        line(x, 543, 10, h, "#ffffff", "Helvetica-Bold")
    for i, row in enumerate(rows):
        y = 485 - 45 * i
        box(42, y, 511, 44, "#eef4fa" if i % 2 == 0 else "#f8fafc")
        for x, value in zip((56, 207, 396), row):
            line(x, y + 17, 10, value)
    box(42, 126, 511, 78, "#fff6df")
    line(56, 174, 12, "For site review only", face="Helvetica-Bold")
    line(56, 151, 11, "Please confirm actual dates and requirements with the school office.")
    line(42, 56, 10, "DEMONSTRATION COPY    /    PARENT AND STUDENT RESOURCES", "#526880")
    line(514, 56, 10, "1  /  1")
    c.save()
    return out.getvalue()


DOCUMENTS = {
    "exam-routine": (
        "Second term examination routine",
        "Grades 9 and 10  /  Practice timetable",
        ("DAY", "SUBJECT", "TIME"),
        [
            ("Sunday", "English", "10:00 - 13:00"),
            ("Monday", "Nepali", "10:00 - 13:00"),
            ("Tuesday", "Mathematics", "10:00 - 13:00"),
            ("Wednesday", "Science", "10:00 - 13:00"),
            ("Thursday", "Social Studies", "10:00 - 13:00"),
        ],
    ),
    "admission-checklist": (
        "Admission enquiry checklist",
        "Questions to take to a first conversation with the school.",
        ("TOPIC", "ASK ABOUT", "NOTES"),
        [
            ("Grade", "Entry requirements", "Previous grade"),
            ("Documents", "Copies or originals", "Confirm at office"),
            ("Subjects", "Available combinations", "Grades 11 and 12"),
            ("Scholarships", "Eligibility and dates", "Ask before applying"),
            ("Next steps", "When to follow up", "Keep a record"),
        ],
    ),
    "progress-report": (
        "Learning progress sheet",
        "Example only. All scores are fictional and no student is identified.",
        ("SUBJECT", "PRACTICE SCORE", "NEXT STEP"),
        [
            ("English", "82 / 100", "Read a short story"),
            ("Mathematics", "78 / 100", "Review fractions"),
            ("Science", "88 / 100", "Record observations"),
            ("Social Studies", "85 / 100", "Draw a local map"),
        ],
    ),
    "reading-log": (
        "Weekly reading log",
        "Write the title and one idea you would like to share with a friend.",
        ("DAY", "BOOK TITLE", "ONE IDEA"),
        [
            (d, "_______________________", "__________________")
            for d in ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
        ],
    ),
}


def load(db, output=None):
    now = datetime.now(NEPAL)
    cache = {}

    def post(
        section, title, body, ne, body_ne, *, age=0, event=None, category="General", pin=False, files=()
    ):
        details = Details(titleNe=ne, bodyNe=body_ne, category=category, pinned=pin)
        event_date = (now.date() + timedelta(days=event)) if event is not None else None
        when = now - timedelta(days=age, minutes=5)
        row = db.execute(
            """INSERT INTO posts(section,title,body,event_date,details,created,publish_at,demo)
                    VALUES(%s,%s,%s,%s,%s,%s,%s,true) RETURNING id""",
            (section, title, body, event_date, json.dumps(details.model_dump()), when, when),
        ).fetchone()
        for i, key in enumerate(files):
            alt = caption = ""
            if key in IMAGES:
                path, alt, caption = IMAGES[key]
                name = path.name
                if key not in cache:
                    cache[key] = prepare(name, path.read_bytes())
            else:
                name = "demo-" + key + ".pdf"
                if key not in cache:
                    data = document(*DOCUMENTS[key])
                    if output:
                        (output / name).write_bytes(data)
                    cache[key] = prepare(name, data)
            media = store(db, name, cache[key])
            db.execute(
                "UPDATE media SET post_id=%s,position=%s,alt=%s,caption=%s WHERE id=%s",
                (row["id"], i, alt, caption, media["id"]),
            )

    post(
        "Notices",
        "Second term exam routine for Grades 9 and 10",
        "Open the sample timetable to check subject order and session times. Use it to plan a revision week.",
        "कक्षा ९ र १० को दोस्रो त्रैमासिक परीक्षा तालिका",
        "विषयको क्रम र समय हेर्न नमुना तालिका खोल्नुहोस्।",
        category="Exam",
        pin=True,
        age=2,
        files=["exam-routine"],
    )
    post(
        "Notices",
        "Grade 11 admission enquiries",
        "Explore Education and Management after SEE. The checklist suggests questions about subjects, documents and scholarships.",
        "कक्षा ११ को भर्नासम्बन्धी जानकारी",
        "शिक्षा र व्यवस्थापनका विषय, कागजात र छात्रवृत्तिबारे सोध्न नमुना सूची हेर्नुहोस्।",
        category="Admission",
        files=["admission-checklist"],
    )
    post(
        "Notices",
        "Parent consultation and progress reports",
        "Use the sample report to prepare questions about your child’s learning. It contains fictional scores only.",
        "अभिभावक भेटघाट र प्रगति विवरण",
        "नमुना प्रगति विवरणमा काल्पनिक अङ्क मात्र छन्।",
        category="Result",
        age=1,
        files=["progress-report"],
    )
    post(
        "Notices",
        "Winter reading challenge",
        "Choose a book in Nepali or English. Each day, jot down one idea to share with a friend.",
        "हिउँदे पठन अभियान",
        "नेपाली वा अङ्ग्रेजी पुस्तक रोजेर हरेक दिन एउटा विचार लेख्नुहोस्।",
        age=3,
        files=["reading-log"],
    )
    post(
        "Notices",
        "Library books before the winter break",
        "This example shows how holiday reminders appear. Please check with the office for actual closure dates.",
        "हिउँदे बिदाअघि पुस्तक फिर्ता",
        "वास्तविक बिदाको मिति विद्यालयमा बुझ्नुहोस्।",
        age=6,
        category="Holiday",
    )
    post(
        "Notices",
        "Inter-house quiz team registration",
        "An example invitation for teams to practise questions about local history, science and literature.",
        "अन्तरसदन हाजिरीजवाफका लागि नाम दर्ता",
        "इतिहास, विज्ञान र साहित्यका प्रश्नको अभ्यास गर्न नमुना निमन्त्रणा।",
        age=10,
    )
    post(
        "News",
        "A quiz in the school courtyard",
        "An archive photograph shows teams gathered outside the classrooms. Try a round at home by asking a family member to name three rivers of Gandaki.",
        "विद्यालय प्राङ्गणमा हाजिरीजवाफ",
        "पुरानो तस्बिरमा कक्षाकोठाबाहिर भेला भएका समूह देखिन्छन्।",
        age=1,
        files=["quiz"],
    )
    post(
        "News",
        "A walk through the school gates",
        "An older photograph from Radio Parbat shows the arch at the entrance to the school in Khanigaun.",
        "विद्यालयको प्रवेशद्वार",
        "रेडियो पर्वतको पुरानो तस्बिरमा खानीगाउँको विद्यालय प्रवेशद्वार देखिन्छ।",
        age=4,
        files=["gate"],
    )
    post(
        "Event",
        "Family open morning",
        "Sample program · 10:00–11:30 am. Meet at the school courtyard for a campus walk and questions about the programs.",
        "अभिभावक खुला बिहान",
        "नमुना कार्यक्रम · बिहान १० देखि ११:३० सम्म।",
        event=5,
        files=["campus"],
    )
    post(
        "Event",
        "Inter-house quiz",
        "Sample program · A courtyard quiz for teams interested in science, language and local geography.",
        "अन्तरसदन हाजिरीजवाफ",
        "नमुना कार्यक्रम · विज्ञान, भाषा र भूगोलसम्बन्धी प्रश्नहरू।",
        event=11,
        files=["quiz"],
    )
    post(
        "Event",
        "Grade 11 subject guidance",
        "A sample session for students comparing Education and Management.",
        "कक्षा ११ विषय परामर्श",
        "शिक्षा र व्यवस्थापनबारे नमुना परामर्श।",
        event=18,
        files=["gate"],
    )
    post(
        "Gallery",
        "Campus life",
        "A walk from the school gate to the morning gathering.",
        "विद्यालय जीवन",
        "प्रवेशद्वारदेखि बिहानी सभासम्म।",
        files=["campus", "gate"],
    )
    post(
        "Gallery",
        "Quiz day",
        "The courtyard becomes a place for friendly competition.",
        "हाजिरीजवाफ",
        "विद्यालय प्राङ्गणमा मैत्रीपूर्ण प्रतियोगिता।",
        age=1,
        files=["quiz"],
    )
    post(
        "Gallery",
        "Khanigaun through the years",
        "Archive photographs of the school entrance and courtyard.",
        "तस्बिरमा खानीगाउँ",
        "विद्यालयको प्रवेशद्वार र प्राङ्गणका पुराना तस्बिरहरू।",
        age=2,
        files=["gate", "quiz", "campus"],
    )


def main():
    parser = argparse.ArgumentParser()
    options = parser.add_mutually_exclusive_group()
    options.add_argument("--hide", action="store_true")
    options.add_argument("--remove", action="store_true")
    args = parser.parse_args()
    run.database()
    with connect() as db:
        initialize(db)
        if args.remove:
            db.execute("DELETE FROM posts WHERE demo")
        elif not args.hide and not db.execute("SELECT 1 FROM posts WHERE demo LIMIT 1").fetchone():
            load(db, run.local)
        db.execute("UPDATE preview_settings SET show_demo=%s", (not (args.hide or args.remove),))
        print("Demo posts:", db.execute("SELECT count(*) AS n FROM posts WHERE demo").fetchone()["n"])


if __name__ == "__main__":
    main()
