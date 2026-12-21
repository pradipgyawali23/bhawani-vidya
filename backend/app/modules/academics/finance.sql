CREATE TABLE IF NOT EXISTS family_notes (
 id bigserial PRIMARY KEY,enrollment bigint REFERENCES enrollments NOT NULL,teacher bigint REFERENCES staff_users NOT NULL,
 parent bigint REFERENCES staff_users NOT NULL,author bigint REFERENCES staff_users NOT NULL,kind text NOT NULL,
 body text NOT NULL,start_day date,end_day date,decision text,created timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS fee_rules(class_id bigint REFERENCES school_classes PRIMARY KEY,amount integer NOT NULL);
CREATE TABLE IF NOT EXISTS fee_awards(enrollment_id bigint REFERENCES enrollments PRIMARY KEY,amount integer NOT NULL,reason text NOT NULL);
CREATE TABLE IF NOT EXISTS payroll(id bigserial PRIMARY KEY, teacher_id bigint REFERENCES staff_users NOT NULL, month date NOT NULL,
 gross integer NOT NULL,deduction integer NOT NULL,reference text NOT NULL UNIQUE,UNIQUE(teacher_id,month));
