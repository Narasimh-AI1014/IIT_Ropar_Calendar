package com.iitrpr.calendar.student;

import com.iitrpr.calendar.domain.AppUserRepository;
import com.iitrpr.calendar.errors.BadRequestException;
import com.iitrpr.calendar.identity.AcademicIdentity;
import com.iitrpr.calendar.identity.AcademicIdentity.Program;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;

/**
 * The student says who they are once, and the site suggests their subjects.
 *  - GET /api/student/me/profile : saved profile, a guess from the email, and the choices for the form
 *  - PUT /api/student/me/profile : {program, dept, year, subgroup}
 *  - GET /api/student/me/catalog : every course, with "suggested" and "picked" flags
 *  - PUT /api/student/me/sections : {course, sections:["G7","D1"]} which section(s) of a course the student attends
 * Ticking a course still uses PUT /api/student/me/selections.
 */
@RestController
@RequestMapping("/api/student/me")
public class StudentProfileController {

    @PersistenceContext
    private EntityManager em;

    private final AppUserRepository users;
    private final StudentSyncService sync;

    public StudentProfileController(AppUserRepository users, StudentSyncService sync) {
        this.users = users;
        this.sync = sync;
    }

    private Long uid(Authentication auth) {
        return users.findByEmail(auth.getName().toLowerCase())
                .orElseThrow(() -> new IllegalStateException("User not found: " + auth.getName()))
                .getId();
    }

    private static Program programOf(String code) {
        try { return Program.valueOf(code.trim().toUpperCase()); }
        catch (Exception e) { return null; }
    }

    // ---------------------------------------------------------------- profile

    @SuppressWarnings("unchecked")
    @GetMapping("/profile")
    public Map<String, Object> profile(Authentication auth) {
        Long uid = uid(auth);
        Map<String, Object> out = new LinkedHashMap<>();

        List<Object[]> r = em.createNativeQuery(
                "SELECT program, dept_code, study_year, subgroup FROM student_profile WHERE user_id = :u")
                .setParameter("u", uid).getResultList();
        if (r.isEmpty()) {
            out.put("profile", null);
        } else {
            Object[] p = r.get(0);
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("program", p[0]);
            m.put("dept", p[1]);
            m.put("year", ((Number) p[2]).intValue());
            m.put("subgroup", p[3] == null ? "" : p[3]);
            out.put("profile", m);
        }

        // A guess from the email, only to pre-fill the form
        AcademicIdentity.Student g = AcademicIdentity.parseStudent(auth.getName(), LocalDate.now());
        if (g == null) {
            out.put("guess", null);
        } else {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("program", g.program().name());
            m.put("dept", g.dept());
            m.put("year", g.studyYear());
            m.put("roll", g.roll());
            out.put("guess", m);
        }

        List<Map<String, Object>> programs = new ArrayList<>();
        for (Program p : Program.values()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("code", p.name());
            m.put("label", p.label);
            m.put("years", p.years);
            programs.add(m);
        }
        out.put("programs", programs);

        // Departments are whatever letters the course codes in the database start with
        List<Object> depts = em.createNativeQuery(
                "SELECT DISTINCT substring(code from '^[A-Z]+') AS d FROM course ORDER BY d").getResultList();
        List<String> names = new ArrayList<>();
        for (Object d : depts) if (d != null) names.add(d.toString());
        out.put("departments", names);
        return out;
    }

    @PutMapping("/profile")
    @Transactional
    public Map<String, Object> saveProfile(Authentication auth, @RequestBody Map<String, Object> body) {
        Long uid = uid(auth);
        Program program = body.get("program") == null ? null : programOf(String.valueOf(body.get("program")));
        String dept = body.get("dept") == null ? "" : String.valueOf(body.get("dept")).trim().toUpperCase();
        String sub = body.get("subgroup") == null ? "" : String.valueOf(body.get("subgroup")).trim();
        int year;
        try { year = Integer.parseInt(String.valueOf(body.get("year"))); }
        catch (Exception e) { throw new BadRequestException("Choose your year"); }

        if (program == null) throw new BadRequestException("Choose your program");
        if (!dept.matches("[A-Z]{2,4}")) throw new BadRequestException("Choose your department (2 to 4 letters, like CS)");
        if (year < 1 || year > program.years) throw new BadRequestException("Year must be 1 to " + program.years + " for " + program.label);
        if (sub.length() > 80) sub = sub.substring(0, 80);

        em.createNativeQuery("""
                INSERT INTO student_profile (user_id, program, dept_code, study_year, subgroup, updated_at)
                VALUES (:u, :p, :d, :y, :s, now())
                ON CONFLICT (user_id) DO UPDATE SET program = EXCLUDED.program, dept_code = EXCLUDED.dept_code,
                    study_year = EXCLUDED.study_year, subgroup = EXCLUDED.subgroup, updated_at = now()
                """)
                .setParameter("u", uid).setParameter("p", program.name()).setParameter("d", dept)
                .setParameter("y", year).setParameter("s", sub.isEmpty() ? null : sub)
                .executeUpdate();

        // Keep the older columns in step, so posts aimed at a department or an entry year still match
        LocalDate t = LocalDate.now();
        int academicStart = t.getMonthValue() >= 7 ? t.getYear() : t.getYear() - 1;
        int entryYear = academicStart - year + 1;
        em.createNativeQuery("UPDATE app_user SET dept_code = :d, entry_year = :e WHERE id = :u")
                .setParameter("d", dept).setParameter("e", entryYear).setParameter("u", uid)
                .executeUpdate();

        sync.scheduleStudent(uid);
        return Map.of("ok", true);
    }

    // ---------------------------------------------------------------- catalog

    @SuppressWarnings("unchecked")
    @GetMapping("/catalog")
    public Map<String, Object> catalog(Authentication auth) {
        Long uid = uid(auth);

        Program program = null;
        String dept = null;
        int year = 0;
        List<Object[]> pr = em.createNativeQuery(
                "SELECT program, dept_code, study_year FROM student_profile WHERE user_id = :u")
                .setParameter("u", uid).getResultList();
        if (!pr.isEmpty()) {
            program = programOf(String.valueOf(pr.get(0)[0]));
            dept = String.valueOf(pr.get(0)[1]);
            year = ((Number) pr.get(0)[2]).intValue();
        }

        List<Object[]> rows = em.createNativeQuery("""
                SELECT c.code, c.title, c.kind, c.instructor_names,
                       (e.user_id IS NOT NULL) AS enrolled, p.picked,
                       EXISTS (SELECT 1 FROM course_slot s WHERE s.course_code = c.code) AS has_slots
                FROM course c
                LEFT JOIN enrolment e ON e.course_code = c.code AND e.user_id = :uid AND e.status = 'ENRO'
                LEFT JOIN student_pick p ON p.user_id = :uid AND p.item_type = 'COURSE' AND p.item_ref = c.code
                ORDER BY c.code
                """).setParameter("uid", uid).getResultList();

        Map<String, TreeSet<String>> sectionsOf = new HashMap<>();
        for (Object[] r : (List<Object[]>) em.createNativeQuery(
                "SELECT DISTINCT course_code, grp FROM course_slot WHERE grp <> ''").getResultList()) {
            sectionsOf.computeIfAbsent(String.valueOf(r[0]), k -> new TreeSet<>(SECTION_ORDER)).add(String.valueOf(r[1]));
        }
        Map<String, List<String>> mine = new HashMap<>();
        for (Object[] r : (List<Object[]>) em.createNativeQuery(
                "SELECT course_code, grp FROM student_section WHERE user_id = :u")
                .setParameter("u", uid).getResultList()) {
            mine.computeIfAbsent(String.valueOf(r[0]), k -> new ArrayList<>()).add(String.valueOf(r[1]));
        }

        List<Map<String, Object>> courses = new ArrayList<>();
        for (Object[] r : rows) {
            String code = String.valueOf(r[0]);
            boolean enrolled = Boolean.TRUE.equals(r[4]);
            AcademicIdentity.Course c = AcademicIdentity.parseCourse(code);

            boolean suggested = false;
            if (program != null && c != null) {
                suggested = c.dept().equalsIgnoreCase(dept) && AcademicIdentity.levelFits(program, year, c);
            }

            Map<String, Object> m = new LinkedHashMap<>();
            m.put("code", code);
            m.put("name", r[1]);
            m.put("kind", r[2]);
            m.put("instructor", r[3]);
            m.put("dept", c == null ? "" : c.dept());
            m.put("level", c == null ? "" : c.levelLabel());
            m.put("hasSlots", Boolean.TRUE.equals(r[6]));
            m.put("enrolled", enrolled);
            m.put("suggested", suggested);
            m.put("picked", r[5] == null ? enrolled : Boolean.TRUE.equals(r[5]));
            m.put("sections", sectionsOf.getOrDefault(code, new TreeSet<>()));
            m.put("mySections", mine.getOrDefault(code, List.of()));
            courses.add(m);
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("hasProfile", program != null);
        out.put("courses", courses);
        return out;
    }

    // ---------------------------------------------------------------- sections

    /** G2 before G10, letters before numbers. */
    private static final Comparator<String> SECTION_ORDER = Comparator
            .comparing((String s) -> s.replaceAll("[0-9]+$", ""))
            .thenComparingInt(s -> {
                String d = s.replaceAll("^[^0-9]*", "");
                try { return d.isEmpty() ? 0 : Integer.parseInt(d.replaceAll("[^0-9].*$", "")); }
                catch (Exception e) { return 0; }
            })
            .thenComparing(Comparator.naturalOrder());

    @SuppressWarnings("unchecked")
    @PutMapping("/sections")
    @Transactional
    public Map<String, Object> saveSections(Authentication auth, @RequestBody Map<String, Object> body) {
        Long uid = uid(auth);
        String course = body.get("course") == null ? "" : String.valueOf(body.get("course")).trim().toUpperCase();
        Object raw = body.get("sections");
        if (course.isEmpty() || !(raw instanceof List)) {
            throw new BadRequestException("Send {\"course\": \"MA201\", \"sections\": [\"G7\"]}");
        }
        Set<String> valid = new HashSet<>((List<String>) em.createNativeQuery(
                "SELECT DISTINCT grp FROM course_slot WHERE course_code = :c AND grp <> ''")
                .setParameter("c", course).getResultList());

        em.createNativeQuery("DELETE FROM student_section WHERE user_id = :u AND course_code = :c")
                .setParameter("u", uid).setParameter("c", course).executeUpdate();
        for (Object o : (List<Object>) raw) {
            String g = String.valueOf(o).trim().toUpperCase();
            if (!valid.contains(g)) continue;
            em.createNativeQuery("INSERT INTO student_section (user_id, course_code, grp) VALUES (:u, :c, :g) ON CONFLICT DO NOTHING")
                    .setParameter("u", uid).setParameter("c", course).setParameter("g", g).executeUpdate();
        }
        sync.scheduleStudent(uid);
        return Map.of("ok", true);
    }
}
