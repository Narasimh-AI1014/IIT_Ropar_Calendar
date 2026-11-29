-- What the student told us about themselves (program, department, year, sub-branch).
-- Used only to suggest subjects. Nothing is hidden because of it.
CREATE TABLE IF NOT EXISTS student_profile (
    user_id     bigint PRIMARY KEY REFERENCES app_user(id) ON DELETE CASCADE,
    program     text    NOT NULL,
    dept_code   text    NOT NULL,
    study_year  integer NOT NULL CHECK (study_year BETWEEN 1 AND 8),
    subgroup    text,
    updated_at  timestamptz NOT NULL DEFAULT now()
);
