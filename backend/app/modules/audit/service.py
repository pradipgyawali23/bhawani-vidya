def audit(db, actor, action, entity, record_id=None, summary=""):
    db.execute(
        """INSERT INTO activity(actor,action,entity,record_id,summary)
                  VALUES (%s,%s,%s,%s,%s)""",
        (actor["name"] + " · " + actor["email"], action, entity, record_id, summary[:180]),
    )
