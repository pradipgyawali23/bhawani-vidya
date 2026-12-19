from ..database.session import connect


def cleanup():
    with connect() as db:
        db.execute("DELETE FROM staff_sessions WHERE expires<=now()")
        db.execute("DELETE FROM attempts WHERE expires<=now()")
        db.execute("DELETE FROM posts WHERE deleted_at<=now()-interval '30 days'")
        db.execute("DELETE FROM submissions WHERE deleted_at<=now()-interval '30 days'")
        db.execute("DELETE FROM media WHERE post_id IS NULL AND created<=now()-interval '24 hours'")
