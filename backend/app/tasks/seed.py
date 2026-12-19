"""Load verified public information once. Run from the project root with python -m backend.seed."""

import run

from ..database.init_db import initialize
from ..database.session import connect


def main():
    run.database()
    with connect() as db:
        initialize(db)
        db.execute("""INSERT INTO posts(section,title,body)
            SELECT 'Welcome','Welcome to Bhawani Vidyapeeth',
            'Find school notices, compare +2 streams or send a question to the school office.'
            WHERE NOT EXISTS (SELECT 1 FROM posts WHERE section='Welcome')""")

        # Both Edusanjal and CollegeNP date the school to 1953. Preserve staff edits.
        db.execute("""
            INSERT INTO posts(section, title, body, details)
            SELECT 'History', 'Secondary education in Khanigaun',
                   'Secondary education at Bhawani Vidyapeeth dates to 1953. Today the school serves families in Khanigaun, Phalewas Municipality, Parbat.',
                   jsonb_build_object('titleNe', 'खानीगाउँमा माध्यमिक शिक्षा',
                     'bodyNe', 'भवानी विद्यापीठमा माध्यमिक शिक्षाको इतिहास सन् १९५३ देखि सुरु हुन्छ। आज विद्यालयले पर्वतको फलेवास नगरपालिका, खानीगाउँका परिवारलाई सेवा दिँदै आएको छ।')
            WHERE NOT EXISTS (SELECT 1 FROM posts WHERE section='History')
        """)


if __name__ == "__main__":
    main()
