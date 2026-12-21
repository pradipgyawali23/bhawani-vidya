ALTER TABLE IF EXISTS posts ADD COLUMN IF NOT EXISTS event_date date;
CREATE TABLE IF NOT EXISTS posts (
 id bigint generated always as identity primary key,
 section text not null, title text not null, body text not null,
 link text not null default '', created timestamptz default now(), event_date date
);
CREATE TABLE IF NOT EXISTS submissions (
 id bigint generated always as identity primary key,
 category text not null, name text not null, contact text not null,
 message text not null, reviewed boolean default false, created timestamptz default now(),
 extension text, attachment bytea
);
ALTER TABLE posts ADD COLUMN IF NOT EXISTS details jsonb NOT NULL DEFAULT '{}';
ALTER TABLE posts
 ADD COLUMN IF NOT EXISTS publish_at timestamptz,
 ADD COLUMN IF NOT EXISTS draft boolean NOT NULL DEFAULT false,
 ADD COLUMN IF NOT EXISTS demo boolean NOT NULL DEFAULT false,
 ADD COLUMN IF NOT EXISTS views bigint NOT NULL DEFAULT 0,
 ADD COLUMN IF NOT EXISTS downloads bigint NOT NULL DEFAULT 0;
UPDATE posts SET publish_at = created WHERE publish_at IS NULL;
ALTER TABLE posts ALTER COLUMN publish_at SET DEFAULT now();
CREATE INDEX IF NOT EXISTS posts_publication ON posts(section, publish_at DESC) WHERE NOT draft;

CREATE TABLE IF NOT EXISTS preview_settings (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 show_demo boolean NOT NULL DEFAULT false
);
INSERT INTO preview_settings DEFAULT VALUES ON CONFLICT DO NOTHING;
ALTER TABLE preview_settings
 ADD COLUMN IF NOT EXISTS site_title text NOT NULL DEFAULT 'Shree Bhawani Vidyapeeth Secondary School',
 ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT 'Community school in Khanigaun, Phalewas-5, Parbat. Find school notices, academic programmes and admission information.';
ALTER TABLE posts
 ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
 ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE submissions
 ADD COLUMN IF NOT EXISTS parent_name text NOT NULL DEFAULT '',
 ADD COLUMN IF NOT EXISTS grade int,
 ADD COLUMN IF NOT EXISTS email text NOT NULL DEFAULT '',
 ADD COLUMN IF NOT EXISTS subject text NOT NULL DEFAULT '',
 ADD COLUMN IF NOT EXISTS note text NOT NULL DEFAULT '',
 ADD COLUMN IF NOT EXISTS replied_at timestamptz,
 ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
CREATE OR REPLACE VIEW public_posts AS
 SELECT * FROM posts WHERE deleted_at IS NULL AND NOT draft AND publish_at <= now()
 AND (NOT demo OR (SELECT show_demo FROM preview_settings));

CREATE TABLE IF NOT EXISTS media (
 id uuid PRIMARY KEY, post_id bigint REFERENCES posts(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('pdf','image')),
 name text NOT NULL, alt text NOT NULL DEFAULT '', caption text NOT NULL DEFAULT '',
 position int NOT NULL DEFAULT 0, created timestamptz NOT NULL DEFAULT now(),
 content bytea NOT NULL, medium bytea, thumb bytea,
 bytes int NOT NULL
);
CREATE INDEX IF NOT EXISTS media_parent ON media(post_id,position);

CREATE TABLE IF NOT EXISTS staff_users (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text NOT NULL,
 email text NOT NULL UNIQUE, password_hash text NOT NULL,
 role text NOT NULL CHECK(role IN ('admin','editor')), active boolean NOT NULL DEFAULT true,
 last_login timestamptz, created timestamptz DEFAULT now()
);
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS change_required boolean NOT NULL DEFAULT false;
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS reset_digest text;
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS reset_until timestamptz;
CREATE TABLE IF NOT EXISTS staff_sessions (
 id uuid PRIMARY KEY, user_id bigint REFERENCES staff_users ON DELETE CASCADE,
 expires timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS activity (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 actor text NOT NULL, action text NOT NULL, entity text NOT NULL,
 record_id bigint, summary text NOT NULL DEFAULT '', created timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS attempts (
 bucket text PRIMARY KEY, hits int NOT NULL, expires timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS outgoing (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 submission_id bigint NOT NULL REFERENCES submissions ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('alert','reply')), recipient text NOT NULL,
 body text NOT NULL, state text NOT NULL DEFAULT 'queued',
 created timestamptz NOT NULL DEFAULT now(), sent_at timestamptz
);
CREATE INDEX IF NOT EXISTS outgoing_parent ON outgoing(submission_id);

ALTER TABLE submissions
 ADD COLUMN IF NOT EXISTS batch text NOT NULL DEFAULT '',
 ADD COLUMN IF NOT EXISTS consent boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS staff_sessions_expiry ON staff_sessions(expires);
CREATE INDEX IF NOT EXISTS attempts_expiry ON attempts(expires);
CREATE INDEX IF NOT EXISTS staged_media_created ON media(created) WHERE post_id IS NULL;

DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='staff_users'::regclass
 AND conname='staff_users_role_check' AND pg_get_constraintdef(oid) NOT LIKE '%student%') THEN
 ALTER TABLE staff_users DROP CONSTRAINT staff_users_role_check;
 ALTER TABLE staff_users ADD CONSTRAINT staff_users_role_check
 CHECK (role IN ('admin','editor','student','teacher','parent'));
 END IF;
END $$;
CREATE TABLE IF NOT EXISTS student_records (
 user_id bigint PRIMARY KEY REFERENCES staff_users(id) ON DELETE CASCADE,
 revision integer NOT NULL,
 data jsonb NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS student_messages (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 student_id bigint NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
 from_student boolean NOT NULL,
 body text NOT NULL,
 created timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS student_thread ON student_messages(student_id,id DESC);
CREATE TABLE IF NOT EXISTS family_links (
 parent_id bigint REFERENCES staff_users(id) ON DELETE CASCADE,
 child_id bigint REFERENCES staff_users(id) ON DELETE CASCADE,
 PRIMARY KEY(parent_id,child_id), CHECK(parent_id<>child_id)
);
CREATE TABLE IF NOT EXISTS parent_messages (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 parent_id bigint NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
 from_parent boolean NOT NULL, body text NOT NULL, created timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS parent_thread ON parent_messages(parent_id,id DESC);

CREATE TABLE IF NOT EXISTS teacher_planners (
 user_id bigint PRIMARY KEY REFERENCES staff_users(id) ON DELETE CASCADE,
 revision integer NOT NULL,
 data jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS teacher_office (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 teacher_id bigint NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK (kind IN ('Messages','Leave Requests','Salary')),
 body text NOT NULL,
 from_office boolean NOT NULL,
 starts date, ends date,
 amount integer,
 status text,
 created timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS teacher_office_history ON teacher_office(teacher_id,kind,id);

ALTER TABLE preview_settings ADD COLUMN IF NOT EXISTS theme jsonb;
