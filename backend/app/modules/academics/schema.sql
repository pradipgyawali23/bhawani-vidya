CREATE TABLE IF NOT EXISTS school_years (
 id bigserial PRIMARY KEY, label text UNIQUE NOT NULL, current_year boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX IF NOT EXISTS current_school_year ON school_years(current_year) WHERE current_year;
CREATE TABLE IF NOT EXISTS school_classes (
 id bigserial PRIMARY KEY, year_id bigint REFERENCES school_years NOT NULL, grade text NOT NULL,
 section text NOT NULL, UNIQUE(year_id,grade,section), UNIQUE(id,year_id)
);
CREATE TABLE IF NOT EXISTS enrollments (
 id bigserial PRIMARY KEY, student_id bigint NOT NULL REFERENCES staff_users,
 class_id bigint NOT NULL, year_id bigint NOT NULL, roll text NOT NULL,
 FOREIGN KEY(class_id,year_id) REFERENCES school_classes(id,year_id),
 UNIQUE(student_id,year_id), UNIQUE(class_id,roll)
);
CREATE TABLE IF NOT EXISTS courses (
 id bigserial PRIMARY KEY, class_id bigint REFERENCES school_classes NOT NULL,
 teacher_id bigint REFERENCES staff_users NOT NULL, subject text NOT NULL, UNIQUE(class_id,subject)
);
CREATE TABLE IF NOT EXISTS school_entries (
 id bigserial PRIMARY KEY, course_id bigint NOT NULL REFERENCES courses,
 enrollment_id bigint REFERENCES enrollments, kind text NOT NULL, day date NOT NULL,
 title text NOT NULL, body text NOT NULL, score numeric(5,2) CHECK(score BETWEEN 0 AND 100),
 author bigint REFERENCES staff_users
);
CREATE UNIQUE INDEX IF NOT EXISTS daily_roll ON school_entries(enrollment_id,day) WHERE kind='Attendance';
CREATE INDEX IF NOT EXISTS course_entries ON school_entries(course_id,enrollment_id);
CREATE TABLE IF NOT EXISTS school_answers (
 entry_id bigint REFERENCES school_entries, enrollment_id bigint REFERENCES enrollments,
 answer text NOT NULL, feedback text NOT NULL DEFAULT '', submitted timestamptz DEFAULT now(),
 PRIMARY KEY(entry_id,enrollment_id)
);
CREATE TABLE IF NOT EXISTS school_ledger (
 id bigserial PRIMARY KEY, enrollment_id bigint NOT NULL REFERENCES enrollments,
 kind text NOT NULL CHECK(kind IN ('Charge','Payment','Issue','Return')),
 amount integer NOT NULL, reference text NOT NULL, created timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS school_receipts ON school_ledger(enrollment_id,kind,reference) WHERE kind IN ('Charge','Payment');
