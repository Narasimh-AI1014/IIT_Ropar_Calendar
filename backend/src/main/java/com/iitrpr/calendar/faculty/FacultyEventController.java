package com.iitrpr.calendar.faculty;

import com.iitrpr.calendar.domain.AppUserRepository;
import com.iitrpr.calendar.errors.BadRequestException;
import com.iitrpr.calendar.student.StudentSyncService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;

/**
 * What faculty can do:
 *  - GET    /api/faculty/courses      courses they may post to (with how many students picked each)
 *  - GET    /api/faculty/events       what they posted
 *  - POST   /api/faculty/events       post a quiz, class change, or announcement / conference
 *  - PUT    /api/faculty/events/{id}  change one of their posts
 *  - DELETE /api/faculty/events/{id}  cancel one of their posts
 *
 * Who is posting always comes from the login token, never from the request.
 * Audience "COURSES" reaches only students who have that course (enrolled or picked it).
 * Audience "ALL" reaches every student.
 */
@RestController
@RequestMapping("/api/faculty")
public class FacultyEventController {

    public static class AudiencePayload {
        public String type;            // ALL or COURSES
        public List<String> courses;
    }

    public static class EventPayload {
        public String title;
        public String category;        // QUIZ, CLASS_CHANGE or EVENT
        public String date;            // YYYY-MM-DD
        public String start;           // HH:mm or empty
        public String end;
        public String venue;           // room number or place
        public String description;
        public Boolean notify;         // true = add to students' Google Calendar by default
        public AudiencePayload audience;
    }

    @PersistenceContext
    private EntityManager em;

    @Autowired
    private StudentSyncService sync;

    private final AppUserRepository users;

    public FacultyEventController(AppUserRepository users) {
        this.users = users;
    }

    private Long uid(Authentication auth) {
        return users.findByEmail(auth.getName().toLowerCase())
                .orElseThrow(() -> new BadRequestException("Logged-in user not found."))
                .getId();
    }

    // ------------------------------------------------------------ courses

    @SuppressWarnings("unchecked")
    @GetMapping("/courses")
    public List<Map<String, Object>> courses(Authentication auth) {
        Long uid = uid(auth);
        boolean assigned = assignedCount(uid) > 0;

        List<Object[]> rows = em.createNativeQuery("""
                SELECT c.code, c.title,
                       (SELECT count(*) FROM app_user u
                        LEFT JOIN enrolment e ON e.user_id = u.id AND e.course_code = c.code AND e.status = 'ENRO'
                        LEFT JOIN student_pick p ON p.user_id = u.id AND p.item_type = 'COURSE' AND p.item_ref = c.code
                        WHERE u.role = 'STUDENT' AND u.active = true
                          AND COALESCE(p.picked, e.user_id IS NOT NULL)) AS students
                FROM course c
                WHERE (:assigned = false OR c.code IN (SELECT course_code FROM course_instructor WHERE user_id = :u))
                ORDER BY c.code
                """).setParameter("assigned", assigned).setParameter("u", uid).getResultList();

        List<Map<String, Object>> out = new ArrayList<>();
        for (Object[] r : rows) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("code", r[0]);
            m.put("title", r[1]);
            m.put("students", ((Number) r[2]).intValue());
            out.add(m);
        }
        return out;
    }

    private int assignedCount(Long uid) {
        return ((Number) em.createNativeQuery("SELECT count(*) FROM course_instructor WHERE user_id = :u")
                .setParameter("u", uid).getSingleResult()).intValue();
    }

    // ------------------------------------------------------------ list

    @SuppressWarnings("unchecked")
    @GetMapping("/events")
    public List<Map<String, Object>> myEvents(Authentication auth) {
        Long uid = uid(auth);
        List<Object[]> rows = em.createNativeQuery("""
                SELECT e.id, e.title, e.category, e.event_date, e.start_time, e.end_time, e.venue, e.description, e.notify,
                       (SELECT string_agg(a.course_code, ',' ORDER BY a.course_code)
                        FROM event_audience a WHERE a.event_id = e.id AND a.type = 'COURSES') AS codes,
                       EXISTS (SELECT 1 FROM event_audience a WHERE a.event_id = e.id AND a.type = 'ALL') AS everyone
                FROM event e
                WHERE e.created_by = :u AND e.cancelled = false
                ORDER BY e.event_date DESC, e.start_time DESC NULLS LAST, e.id DESC
                """).setParameter("u", uid).getResultList();

        List<Map<String, Object>> out = new ArrayList<>();
        for (Object[] r : rows) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", ((Number) r[0]).longValue());
            m.put("title", r[1]);
            m.put("category", r[2] == null ? "EVENT" : r[2].toString().toUpperCase());
            m.put("date", r[3].toString());
            m.put("start", hhmm(r[4]));
            m.put("end", hhmm(r[5]));
            m.put("venue", r[6] == null ? "" : r[6]);
            m.put("description", r[7] == null ? "" : r[7]);
            m.put("notify", Boolean.TRUE.equals(r[8]));
            m.put("courses", r[9] == null ? List.of() : Arrays.asList(r[9].toString().split(",")));
            m.put("everyone", Boolean.TRUE.equals(r[10]));
            out.add(m);
        }
        return out;
    }

    // ------------------------------------------------------------ create

    @PostMapping("/events")
    @Transactional
    public Map<String, Object> create(Authentication auth, @RequestBody EventPayload p) {
        Long uid = uid(auth);
        Checked c = check(p, uid);

        Number id = (Number) em.createNativeQuery("""
                INSERT INTO event (title, category, event_date, start_time, end_time, venue, description,
                                   created_by, cancelled, notify)
                VALUES (:t, :cat, CAST(:d AS date), CAST(:st AS time), CAST(:en AS time), :v, :ds, :by, false, :n)
                RETURNING id
                """)
                .setParameter("t", c.title).setParameter("cat", c.category)
                .setParameter("d", c.date.toString())
                .setParameter("st", c.start == null ? null : c.start.toString())
                .setParameter("en", c.end == null ? null : c.end.toString())
                .setParameter("v", c.venue).setParameter("ds", c.description)
                .setParameter("by", uid).setParameter("n", c.notify)
                .getSingleResult();

        saveAudience(id.longValue(), c);
        audit(uid, "FACULTY_CREATE_EVENT", id + " " + c.title);
        sync.scheduleAllConnected();           // students' Google calendars update in a few seconds

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", id.longValue());
        out.put("reached", reached(c));
        return out;
    }

    // ------------------------------------------------------------ change / cancel

    @PutMapping("/events/{id}")
    @Transactional
    public Map<String, Object> update(Authentication auth, @PathVariable("id") Long id, @RequestBody EventPayload p) {
        Long uid = uid(auth);
        requireMine(id, uid);
        Checked c = check(p, uid);

        em.createNativeQuery("""
                UPDATE event SET title = :t, category = :cat, event_date = CAST(:d AS date),
                       start_time = CAST(:st AS time), end_time = CAST(:en AS time),
                       venue = :v, description = :ds, notify = :n, updated_at = now()
                WHERE id = :id
                """)
                .setParameter("t", c.title).setParameter("cat", c.category)
                .setParameter("d", c.date.toString())
                .setParameter("st", c.start == null ? null : c.start.toString())
                .setParameter("en", c.end == null ? null : c.end.toString())
                .setParameter("v", c.venue).setParameter("ds", c.description)
                .setParameter("n", c.notify).setParameter("id", id)
                .executeUpdate();

        em.createNativeQuery("DELETE FROM event_audience WHERE event_id = :id").setParameter("id", id).executeUpdate();
        saveAudience(id, c);
        audit(uid, "FACULTY_UPDATE_EVENT", id + " " + c.title);
        sync.scheduleAllConnected();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", id);
        out.put("reached", reached(c));
        return out;
    }

    @DeleteMapping("/events/{id}")
    @Transactional
    public Map<String, Object> cancel(Authentication auth, @PathVariable("id") Long id) {
        Long uid = uid(auth);
        requireMine(id, uid);
        em.createNativeQuery("UPDATE event SET cancelled = true, updated_at = now() WHERE id = :id")
                .setParameter("id", id).executeUpdate();
        audit(uid, "FACULTY_CANCEL_EVENT", String.valueOf(id));
        sync.scheduleAllConnected();           // removes it from students' Google calendars
        return Map.of("ok", true);
    }

    private void requireMine(Long id, Long uid) {
        List<?> r = em.createNativeQuery("SELECT 1 FROM event WHERE id = :id AND created_by = :u")
                .setParameter("id", id).setParameter("u", uid).getResultList();
        if (r.isEmpty()) throw new BadRequestException("You can only change or cancel your own posts.");
    }

    // ------------------------------------------------------------ checks

    private static class Checked {
        String title, category, venue, description, audienceType;
        LocalDate date;
        LocalTime start, end;
        boolean notify;
        List<String> courses = new ArrayList<>();
    }

    @SuppressWarnings("unchecked")
    private Checked check(EventPayload p, Long uid) {
        if (p == null) throw new BadRequestException("Nothing was sent.");
        Checked c = new Checked();

        c.title = p.title == null ? "" : p.title.trim();
        if (c.title.isEmpty()) throw new BadRequestException("Title is required.");
        if (c.title.length() > 200) throw new BadRequestException("Title is too long (200 letters at most).");

        String cat = p.category == null ? "" : p.category.trim().toUpperCase();
        c.category = switch (cat) {
            case "QUIZ", "TEST" -> "quiz";
            case "CLASS_CHANGE", "EXTRA_CLASS", "LECTURE_ALTERATION" -> "lecture_alteration";
            case "EVENT", "ANNOUNCEMENT", "CONFERENCE" -> "event";
            default -> throw new BadRequestException("Choose what you are posting: quiz, class change or announcement.");
        };

        try { c.date = LocalDate.parse(p.date == null ? "" : p.date.trim()); }
        catch (Exception e) { throw new BadRequestException("Choose a valid date."); }
        c.start = time(p.start, "start");
        c.end = time(p.end, "end");
        if (c.end != null && c.start == null) throw new BadRequestException("Add a start time, or clear the end time.");
        if (c.start != null && c.end != null && !c.end.isAfter(c.start)) {
            throw new BadRequestException("The end time must be after the start time.");
        }

        c.venue = blankToNull(p.venue, 120);
        c.description = blankToNull(p.description, 2000);
        c.notify = p.notify == null || p.notify;      // default: put it in students' calendars

        String type = p.audience == null || p.audience.type == null ? "" : p.audience.type.trim().toUpperCase();
        if (!type.equals("ALL") && !type.equals("COURSES")) {
            throw new BadRequestException("Choose who this is for: everyone, or students of certain courses.");
        }
        c.audienceType = type;

        if (type.equals("COURSES")) {
            Set<String> codes = new LinkedHashSet<>();
            if (p.audience.courses != null) {
                for (String s : p.audience.courses) {
                    if (s != null && !s.isBlank()) codes.add(s.trim().toUpperCase());
                }
            }
            if (codes.isEmpty()) throw new BadRequestException("Choose at least one course.");

            List<String> known = em.createNativeQuery("SELECT code FROM course WHERE code IN (:c)")
                    .setParameter("c", codes).getResultList();
            for (String code : codes) {
                if (!known.contains(code)) throw new BadRequestException("Unknown course: " + code);
            }
            // If the admin office has assigned courses to this teacher, only those may be used.
            if (assignedCount(uid) > 0) {
                List<String> mine = em.createNativeQuery(
                        "SELECT course_code FROM course_instructor WHERE user_id = :u")
                        .setParameter("u", uid).getResultList();
                for (String code : codes) {
                    if (!mine.contains(code)) {
                        throw new BadRequestException("You are not assigned to teach " + code + ".");
                    }
                }
            }
            c.courses.addAll(codes);
        }
        return c;
    }

    private void saveAudience(Long eventId, Checked c) {
        if (c.audienceType.equals("ALL")) {
            em.createNativeQuery("INSERT INTO event_audience (event_id, type) VALUES (:e, 'ALL')")
                    .setParameter("e", eventId).executeUpdate();
            return;
        }
        for (String code : c.courses) {
            em.createNativeQuery("INSERT INTO event_audience (event_id, type, course_code) VALUES (:e, 'COURSES', :c)")
                    .setParameter("e", eventId).setParameter("c", code).executeUpdate();
        }
    }

    private int reached(Checked c) {
        if (c.audienceType.equals("ALL")) {
            return ((Number) em.createNativeQuery(
                    "SELECT count(*) FROM app_user WHERE role = 'STUDENT' AND active = true").getSingleResult()).intValue();
        }
        return ((Number) em.createNativeQuery("""
                SELECT count(*) FROM app_user u
                WHERE u.role = 'STUDENT' AND u.active = true
                  AND EXISTS (
                      SELECT 1 FROM course c WHERE c.code IN (:codes)
                        AND COALESCE(
                              (SELECT p.picked FROM student_pick p
                                WHERE p.user_id = u.id AND p.item_type = 'COURSE' AND p.item_ref = c.code),
                              EXISTS (SELECT 1 FROM enrolment e
                                       WHERE e.user_id = u.id AND e.course_code = c.code AND e.status = 'ENRO')))
                """).setParameter("codes", c.courses).getSingleResult()).intValue();
    }

    private void audit(Long uid, String action, String detail) {
        em.createNativeQuery("INSERT INTO audit_log (user_id, action, detail) VALUES (:u, :a, :d)")
                .setParameter("u", uid).setParameter("a", action).setParameter("d", detail).executeUpdate();
    }

    private static LocalTime time(String s, String which) {
        if (s == null || s.isBlank()) return null;
        try { return LocalTime.parse(s.trim()); }
        catch (Exception e) { throw new BadRequestException("The " + which + " time is not valid."); }
    }

    private static String blankToNull(String s, int max) {
        if (s == null || s.isBlank()) return null;
        String t = s.trim();
        return t.length() > max ? t.substring(0, max) : t;
    }

    private static String hhmm(Object t) {
        if (t == null) return null;
        String s = t.toString();
        return s.length() >= 5 ? s.substring(0, 5) : s;
    }
}
