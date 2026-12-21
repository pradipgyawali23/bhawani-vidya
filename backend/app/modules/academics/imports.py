import csv
from io import BytesIO, StringIO
from zipfile import ZipFile

from fastapi import HTTPException, UploadFile


def read_rows(file: UploadFile):
    data = file.file.read(1_000_001)
    if len(data) > 1_000_000:
        raise HTTPException(413, "Use a file under 1 MB.")
    try:
        if (file.filename or "").lower().endswith(".xlsx"):
            from openpyxl import load_workbook

            with ZipFile(BytesIO(data)) as archive:
                if sum(item.file_size for item in archive.infolist()) > 8_000_000:
                    raise ValueError
            book = load_workbook(BytesIO(data), read_only=True, keep_links=False)
            try:
                rows = list(
                    book.active.iter_rows(max_col=2, max_row=502, values_only=True)
                )
            finally:
                book.close()
        else:
            rows = list(csv.reader(StringIO(data.decode("utf-8-sig"))))
        if [str(v).strip().lower() for v in rows[0]] != ["email", "roll"]:
            raise ValueError
        result = []
        for row in rows[1:]:
            if not any(v is not None for v in row):
                continue
            email, roll = row
            if not email or roll is None or not 1 <= len(str(roll).strip()) <= 18:
                raise ValueError
            result.append((str(email).lower().strip(), str(roll).strip()))
        if not 1 <= len(result) <= 500:
            raise ValueError
        return result
    except Exception as exc:
        raise HTTPException(
            422, "Use 1–500 rows with email,roll headers in CSV or XLSX."
        ) from exc
