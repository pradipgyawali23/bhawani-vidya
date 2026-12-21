from collections import defaultdict
from statistics import mean


def history(db, uid):
    years = db.execute(
        """SELECT e.id,e.class_id,g.grade,g.section,e.roll,y.label AS session,y.current_year
        FROM enrollments e JOIN school_classes g ON g.id=e.class_id JOIN school_years y ON y.id=e.year_id
        WHERE e.student_id=%s ORDER BY y.current_year DESC,y.id DESC""",
        (uid,),
    ).fetchall()
    for year in years:
        entries = db.execute(
            """SELECT x.id,x.kind,x.title,x.body,x.day,x.score,c.subject,a.answer,a.feedback
            FROM courses c JOIN school_entries x ON x.course_id=c.id
            LEFT JOIN school_answers a ON a.entry_id=x.id AND a.enrollment_id=%s
            WHERE c.class_id=%s AND (x.enrollment_id IS NULL OR x.enrollment_id=%s)
            ORDER BY x.day DESC,x.id DESC""",
            (year["id"], year["class_id"], year["id"]),
        ).fetchall()
        ledger = db.execute(
            "SELECT * FROM school_ledger WHERE enrollment_id=%s ORDER BY id DESC",
            (year["id"],),
        ).fetchall()
        year.update(entries=entries, ledger=ledger)
        marks = {
            r["subject"]: []
            for r in db.execute(
                "SELECT subject FROM courses WHERE class_id=%s ORDER BY subject",
                (year["class_id"],),
            )
        }
        months = defaultdict(list)
        tasks = []
        exams = []
        for item in entries:
            title = item["subject"] + " · " + item["title"]
            if item["kind"] == "Mark":
                marks[item["subject"]].append(float(item["score"]))
            elif item["kind"] == "Attendance":
                months[item["day"].strftime("%Y-%m")].append(item["title"] == "Present")
            elif item["kind"] == "Assignment":
                tasks.append(
                    {
                        "label": title,
                        "value": "Reviewed"
                        if item["feedback"]
                        else "Submitted"
                        if item["answer"]
                        else "Pending",
                    }
                )
            elif item["kind"] == "Exam":
                exams.append({"label": title, "value": str(item["day"])})
        averages = [mean(scores) for scores in marks.values() if scores]
        year.update(
            subjects=[
                {"label": k, "value": round(mean(v), 2) if v else None}
                for k, v in marks.items()
            ],
            gpa=round(mean(averages) / 25, 2) if averages else None,
            monthly=[
                {"label": k, "value": round(100 * mean(v), 1)}
                for k, v in sorted(months.items())
            ],
            days=sum(map(len, months.values())),
            present=sum(sum(v) for v in months.values()),
            assignments=tasks,
            exams=exams,
            charges=sum(r["amount"] for r in ledger if r["kind"] == "Charge"),
            paid=sum(r["amount"] for r in ledger if r["kind"] == "Payment"),
            library=[
                {
                    "label": r["reference"],
                    "value": r["kind"] + " · " + str(r["created"].date()),
                }
                for r in ledger
                if r["kind"] in ("Issue", "Return")
            ],
        )
    return years


def synchronize(db, uid, record):
    years = history(db, uid)
    if years and years[0]["current_year"]:
        current = years[0]
        for key in (
            "grade",
            "section",
            "roll",
            "session",
            "subjects",
            "gpa",
            "monthly",
            "days",
            "present",
            "assignments",
            "exams",
            "charges",
            "paid",
            "library",
        ):
            record[key] = current[key]
    return years
