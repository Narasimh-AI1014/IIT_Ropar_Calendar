package com.iitrpr.calendar.identity;

import java.time.LocalDate;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Reads the facts hidden inside an IIT Ropar student email and inside a course code.
 *
 *   2026csm1035@iitrpr.ac.in  ->  entry year 2026, department CS, program M.Tech, roll 2026CSM1035
 *   aman.2024csb1001@...      ->  the same idea, with a name in front
 *   CS506                     ->  department CS, level 5 (first year of a master's program)
 *
 * Pure Java: no Spring, no database. Safe to unit test.
 */
public final class AcademicIdentity {

    private AcademicIdentity() {}

    // program letter: b = B.Tech, m = M.Tech, z = PhD (p also accepted)
    // year (4 digits) + department (2 letters) + program (1 letter) + serial (3 or 4 digits)
    private static final Pattern EMAIL_ID =
            Pattern.compile("(?:^|[^0-9a-z])(\\d{4})([a-z]{2})([a-z])(\\d{3,4})(?=@|$)");

    private static final Pattern COURSE = Pattern.compile("^([A-Z]{2,3})\\s*-?\\s*(\\d{3})$");

    public enum Program {
        BTECH("B.Tech", 4), MTECH("M.Tech", 2), MSC("MSc", 2), MS("MS (Research)", 2), PHD("PhD", 6), UNKNOWN("Other", 4);
        public final String label;
        public final int years;
        Program(String label, int years) { this.label = label; this.years = years; }
    }

    public record Student(String email, int entryYear, String dept, Program program,
                          String roll, int studyYear, boolean graduated) {
        /** Example: "M.Tech year 1, CS, entered 2026". */
        public String label() {
            return program.label + " year " + studyYear + ", " + dept + ", entered " + entryYear;
        }
    }

    public record Course(String code, String dept, int number, int level) {
        /** What the first digit of the number means. */
        public String levelLabel() {
            return switch (level) {
                case 1 -> "B.Tech year 1";
                case 2 -> "B.Tech year 2";
                case 3 -> "B.Tech year 3";
                case 4 -> "B.Tech year 4";
                case 5 -> "Master's level 1";
                case 6 -> "Master's level 2";
                default -> "Research level";
            };
        }
    }

    // ---------------------------------------------------------------- email

    /** Returns null when the email does not look like a student email. */
    public static Student parseStudent(String email, LocalDate today) {
        if (email == null) return null;
        String e = email.trim().toLowerCase();
        int at = e.indexOf('@');
        String local = at >= 0 ? e.substring(0, at) : e;
        Matcher m = EMAIL_ID.matcher(local);
        if (!m.find()) return null;

        int entry = Integer.parseInt(m.group(1));
        String deptLetters = m.group(2);
        char prog = m.group(3).charAt(0);
        String serial = m.group(4);

        Program program = switch (prog) {
            case 'b' -> Program.BTECH;
            case 'm' -> Program.MTECH;
            case 'z', 'p' -> Program.PHD;
            default -> Program.UNKNOWN;
        };
        // No list of branches to maintain: the two letters ARE the department code (CS, EE, ME, ...).
        String dept = deptLetters.toUpperCase();
        String roll = (m.group(1) + deptLetters + m.group(3) + serial).toUpperCase();

        // The academic year starts in July/August.
        int elapsed = today.getYear() - entry + (today.getMonthValue() >= 7 ? 1 : 0);
        if (elapsed < 1) elapsed = 1;
        boolean graduated = elapsed > program.years;
        int studyYear = Math.min(elapsed, program.years);

        return new Student(e, entry, dept, program, roll, studyYear, graduated);
    }

    // --------------------------------------------------------------- course

    /** Returns null for a code such as "CS506" that cannot be read. Accepts "CS 506" and "cs506". */
    public static Course parseCourse(String code) {
        if (code == null) return null;
        Matcher m = COURSE.matcher(code.trim().toUpperCase());
        if (!m.matches()) return null;
        int number = Integer.parseInt(m.group(2));
        return new Course(m.group(1) + m.group(2), m.group(1), number, number / 100);
    }

    /**
     * Is this course a sensible suggestion for this student?
     * B.Tech year y  -> level y courses.
     * M.Tech, MSc, MS: year 1 -> level 5.  year 2 -> level 5 or 6.
     * PhD            -> level 5 and above.
     */
    public static boolean levelFits(Student s, Course c) {
        if (s == null) return false;
        return levelFits(s.program(), s.studyYear(), c);
    }

    /** Same rule, from a program and a year the student chose by hand. */
    public static boolean levelFits(Program program, int year, Course c) {
        if (program == null || c == null) return false;
        return switch (program) {
            case BTECH -> c.level() == year;
            case MTECH, MSC, MS -> year <= 1 ? c.level() == 5 : (c.level() == 5 || c.level() == 6);
            case PHD -> c.level() >= 5;
            case UNKNOWN -> true;
        };
    }

    public static boolean sameDept(Student s, Course c) {
        return s != null && c != null && s.dept().equalsIgnoreCase(c.dept());
    }
}
