"""Run with release_checks.py academics in the disposable local schema."""

import os
from io import BytesIO
from secrets import token_hex

from fastapi.testclient import TestClient
from openpyxl import Workbook
from psycopg.conninfo import conninfo_to_dict


def main():
    db = conninfo_to_dict(os.environ["DATABASE_URL"])
    if db.get("host") != "127.0.0.1" or not db.get("options", "").startswith(
        "-csearch_path=release_"
    ):
        raise SystemExit("Run through release_checks.py")
    from backend.app.main import app

    prefix = "/api/academics/"
    with TestClient(app, client=("academic-test", 50000)) as client:

        def post(path, **data):
            response = client.post(prefix + path, json=data)
            assert response.is_success, (path, response.status_code, response.text)
            return response.json()

        def office():
            return client.get(prefix + "office").raise_for_status().json()

        def admin():
            client.post(
                "/api/auth/login", json={"password": os.environ["ADMIN_KEY"]}
            ).raise_for_status()

        admin()
        accounts = {}
        for key, role in [
            ("student", "student"),
            ("second", "student"),
            ("third", "student"),
            ("teacher", "teacher"),
            ("other", "teacher"),
            ("parent", "parent"),
        ]:
            data = {"email": token_hex(6) + "@example.org", "password": token_hex(14)}
            row = (
                client.post("/api/admin/users", json=dict(data, name=key, role=role))
                .raise_for_status()
                .json()
            )
            accounts[key] = (row["id"], data)

        activated = set()

        def login(key):
            password = token_hex(14)
            client.post(
                "/api/auth/login", json=dict(accounts[key][1], new_password=password)
            ).raise_for_status()
            if key not in activated:
                accounts[key][1]["password"] = password
                activated.add(key)

        uid = accounts["student"][0]
        parent = accounts["parent"][0]
        client.put(
            f"/api/admin/parents/{parent}/children/{uid}?linked=true"
        ).raise_for_status()
        post("year", label="2083")
        year = office()["years"][0]["id"]
        post("class", year_id=year, grade="7", section="A")
        group = office()["classes"][0]["id"]
        post(
            "course",
            class_id=group,
            teacher_id=accounts["teacher"][0],
            subject="English",
        )
        post("enroll", class_id=group, email=accounts["student"][1]["email"], roll="1")
        url = prefix + "import/" + str(group)
        csv = "email,roll\n" + accounts["second"][1]["email"] + ",2\n"
        assert (
            client.post(
                url, files={"file": ("test.csv", csv + "missing@example.org,4")}
            ).status_code
            == 422
        )
        assert len(office()["roster"]) == 1
        client.post(url, files={"file": ("test.csv", csv)}).raise_for_status()
        book = Workbook()
        book.active.append(["email", "roll"])
        book.active.append([accounts["third"][1]["email"], 3])
        buf = BytesIO()
        book.save(buf)
        client.post(
            url, files={"file": ("test.xlsx", buf.getvalue())}
        ).raise_for_status()
        data = office()
        assert len(data["roster"]) == 3
        eid = next(r["id"] for r in data["roster"] if r["student_id"] == uid)
        course = data["courses"][0]["id"]
        for kind, amount in [
            ("Charge", 500),
            ("Payment", 200),
            ("Issue", 0),
            ("Return", 0),
        ]:
            post("ledger", kind=kind, amount=amount, reference="A1", enrollment_id=eid)
        teacher_id = accounts["teacher"][0]
        post(f"fees/{group}", amount=1000)
        post(f"award/{eid}", amount=300, reason="Scholarship")
        for _ in range(2):
            post(f"invoice/{group}", month="2026-10-01")
        post(
            "payroll",
            teacher_id=teacher_id,
            month="2026-10-01",
            gross=35000,
            deduction=1000,
            reference="Payroll-1",
        )
        login("teacher")
        assert client.get(prefix + "payslips").json()[0]["gross"] == 35000
        assert len(client.get(prefix + "teaching").json()["roster"]) == 3
        common = {"course_id": course, "day": "2026-10-20"}
        post("entry", **common, enrollment_id=eid, kind="Attendance", title="Absent")
        post("entry", **common, enrollment_id=eid, kind="Mark", title="Test", score=90)
        task = post("entry", **common, kind="Assignment", title="Write")["id"]
        login("student")
        assert client.get(prefix + "office").status_code == 403
        post(f"answer/{task}", body="Essay")
        login("other")
        assert (
            client.post(
                prefix + f"feedback/{task}/{eid}", json={"body": "No"}
            ).status_code
            == 403
        )
        login("teacher")
        post(f"feedback/{task}/{eid}", body="Well done")
        login("parent")
        child = client.get("/api/parent/me").raise_for_status().json()["children"][0]
        assert child["record"]["gpa"] == 3.6 and child["record"]["present"] == 0
        assert child["record"]["days"] == 1 and any(
            x["title"] == "Absent" for x in child["history"][0]["entries"]
        )
        assert child["record"]["paid"] == 200 and len(child["record"]["library"]) == 2
        assert child["record"]["assignments"][0]["value"] == "Reviewed"
        assert child["record"]["charges"] == 1200
        contact = dict(enrollment=eid, parent=parent, teacher=teacher_id)
        note = post(
            "family",
            **contact,
            kind="Leave",
            start="2026-10-10",
            end="2026-10-12",
            body="Family visit",
        )
        assert client.post(prefix + f"leave/{note['id']}/Approved").status_code == 403
        login("teacher")
        post(f"leave/{note['id']}/Approved")
        post("family", **contact, kind="Message", body="Approved for these dates")
        login("second")
        assert client.get("/api/student/me").json()["record"]["gpa"] is None
        admin()
        post("year", label="2084")
        post("class", year_id=office()["years"][0]["id"], grade="8", section="A")
        post(
            "promote",
            source=group,
            destination=office()["classes"][0]["id"],
            students=[eid],
        )
        assert len(office()["roster"]) == 4
        login("student")
        history = client.get("/api/student/me").json()["history"]
        assert len(history) == 2 and history[1]["gpa"] == 3.6
        print(
            "Academic register, imports, classroom, family, ledger and promotion passed"
        )


if __name__ == "__main__":
    main()
