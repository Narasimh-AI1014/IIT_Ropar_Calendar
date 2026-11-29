-- Which section(s) of a course each student attends (a course can run as G1..G12, D1..D4 and so on).
CREATE TABLE IF NOT EXISTS student_section (
    user_id     bigint NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    course_code text   NOT NULL REFERENCES course(code) ON DELETE CASCADE,
    grp         text   NOT NULL,
    PRIMARY KEY (user_id, course_code, grp)
);
