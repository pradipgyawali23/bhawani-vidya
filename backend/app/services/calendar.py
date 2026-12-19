from datetime import timedelta, timezone

import nepali_datetime

NEPAL = timezone(timedelta(hours=5, minutes=45))

MONTHS = ["वैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज", "कात्तिक", "मंसिर", "पुस", "माघ", "फागुन", "चैत"]

DIGITS = str.maketrans("0123456789", "०१२३४५६७८९")


def bs_label(day):
    try:
        bs = nepali_datetime.date.from_datetime_date(day)
    except (ValueError, OverflowError):
        return None
    return f"{bs.year} {MONTHS[bs.month - 1]} {bs.day}".translate(DIGITS)
