import { useEffect, useMemo, useState } from "react";
import { BellRing, BookOpen, CalendarCheck, CalendarDays, Megaphone, Search, Users } from "lucide-react";
import { facultyApi } from "../api/facultyApi";
import { Alert, ButtonLink, CountUp, EmptyState, PageHero, longDate, todayISO } from "../components/ui";
import { sortKey, typeOf } from "../lib/categories";

const errMsg = (e) => e?.response?.data?.message || e?.message || "Something went wrong.";
const HUES = [217, 160, 265, 28, 190, 340, 95, 45];

export default function Courses() {
  const [courses, setCourses] = useState(null);
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    facultyApi.getMyCourses().then(setCourses).catch((e) => { setCourses([]); setError(errMsg(e)); });
    facultyApi.getMyEvents().then(setEvents).catch(() => setEvents([]));
  }, []);

  const today = todayISO();
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (courses || []).filter((c) => !q || c.code.toLowerCase().includes(q) || String(c.title).toLowerCase().includes(q));
  }, [courses, query]);

  const total = (courses || []).reduce((a, c) => a + (c.students || 0), 0);
  const maxStudents = Math.max(1, ...(courses || []).map((c) => c.students || 0));
  const postsFor = (code) => events.filter((e) => e.date >= today && (e.courses || []).includes(code)).sort((a, b) => sortKey(a).localeCompare(sortKey(b)));

  return (
    <div className="space-y-7">
      <PageHero
        crumbs={[{ label: "Home", to: "/" }, { label: "My courses" }]}
        eyebrow="Course management"
        title="My courses"
        lead="Every course you can post to, with its registered students and what is scheduled next."
        aside={
          <div className="flex gap-3">
            <div className="hero-stat"><b><CountUp value={courses?.length ?? 0} /></b><span>courses</span></div>
            <div className="hero-stat"><b><CountUp value={total} /></b><span>students in total</span></div>
          </div>
        }
      />

      {error && <Alert>Could not load your courses: {error}</Alert>}

      <div className="flex flex-wrap items-center gap-3">
        <div className="inp-wrap w-full sm:w-80">
          <Search />
          <input className="inp" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by course code or name" aria-label="Search courses" />
        </div>
        {courses && <span className="chip chip-plain ml-auto">{shown.length} of {courses.length}</span>}
      </div>

      {!courses && (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => <div key={i} className="skel" style={{ height: 250, borderRadius: 20 }} />)}
        </div>
      )}

      {courses && shown.length === 0 && (
        <div className="card">
          <EmptyState icon={BookOpen} title={courses.length ? "No course matches" : "No courses yet"}>
            {courses.length ? "Try another code or name." : "No courses are linked to your account yet. Please contact the academic section."}
          </EmptyState>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((c, i) => {
          const posts = postsFor(c.code);
          const next = posts[0];
          const h = HUES[i % HUES.length];
          return (
            <article key={c.code} className="card card-hover reveal overflow-hidden" style={{ "--i": i % 6 }}>
              <div className="relative p-5 text-white" style={{ background: `linear-gradient(135deg, hsl(${h} 65% 32%), hsl(${h} 70% 48%))` }}>
                <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full" style={{ background: "rgba(255,255,255,.12)" }} />
                <span className="mono rounded-lg px-2 py-1 text-xs font-bold" style={{ background: "rgba(255,255,255,.18)" }}>{c.code}</span>
                <h3 className="display mt-3 text-lg leading-snug" style={{ color: "#fff" }}>{c.title}</h3>
              </div>
              <div className="space-y-4 p-5">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold muted">Registered students</p>
                    <p className="display text-3xl"><CountUp value={c.students || 0} /></p>
                  </div>
                  <span className="chip chip-acc"><Users style={{ width: 13, height: 13 }} /> {Math.round((100 * (c.students || 0)) / maxStudents)}% of largest</span>
                </div>
                <div className="stat-bar" style={{ "--c": `hsl(${h} 70% 45%)`, marginTop: 0 }}><i style={{ width: `${(100 * (c.students || 0)) / maxStudents}%` }} /></div>
                <div className="rounded-2xl p-3" style={{ background: "var(--bg)" }}>
                  <p className="text-xs font-semibold muted">Next on the calendar</p>
                  {next ? (
                    <p className="mt-1 flex items-center gap-2 text-sm font-semibold">
                      <span className={`chip ${typeOf(next.category).cat}`}><span className="dot" />{typeOf(next.category).short}</span>
                      <span className="truncate">{next.title}</span>
                    </p>
                  ) : (
                    <p className="mt-1 text-sm muted">Nothing scheduled yet.</p>
                  )}
                  {next && <p className="mt-1 flex items-center gap-1.5 text-xs muted"><CalendarDays style={{ width: 13, height: 13 }} /> {longDate(next.date)} · {posts.length} upcoming</p>}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <ButtonLink to={`/events/new?type=QUIZ&course=${encodeURIComponent(c.code)}`} variant="soft" size="sm" icon={CalendarCheck}>Quiz</ButtonLink>
                  <ButtonLink to={`/events/new?type=CLASS_CHANGE&course=${encodeURIComponent(c.code)}`} variant="soft" size="sm" icon={BellRing}>Class</ButtonLink>
                  <ButtonLink to={`/events/new?type=EVENT&course=${encodeURIComponent(c.code)}`} variant="soft" size="sm" icon={Megaphone}>Notice</ButtonLink>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
