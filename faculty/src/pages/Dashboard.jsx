import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CalendarDays, CalendarPlus, Clock, ListChecks, MapPin, Users } from "lucide-react";
import { facultyApi } from "../api/facultyApi";
import { useAuth } from "../context/AuthContext";
import {
  Alert, ButtonLink, Card, CountUp, DateBlock, EmptyState, PageHero, SectionTitle, SkeletonRows, Stat,
  addDaysISO, firstName, greeting, relDay, toDate, todayISO,
} from "../components/ui";
import { POST_TYPES, sortKey, timeRange, typeOf } from "../lib/categories";

const errMsg = (e) => e?.response?.data?.message || e?.message || "Something went wrong.";

export default function Dashboard() {
  const { user } = useAuth();
  const [events, setEvents] = useState(null);
  const [courses, setCourses] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    facultyApi.getMyEvents().then(setEvents).catch((e) => { setEvents([]); setError(errMsg(e)); });
    facultyApi.getMyCourses().then(setCourses).catch(() => setCourses([]));
  }, []);

  const today = todayISO();
  const upcoming = useMemo(() => (events || []).filter((e) => e.date >= today).sort((a, b) => sortKey(a).localeCompare(sortKey(b))), [events, today]);
  const thisWeek = upcoming.filter((e) => e.date <= addDaysISO(6));
  const students = (courses || []).reduce((a, c) => a + (c.students || 0), 0);
  const maxStudents = Math.max(1, ...(courses || []).map((c) => c.students || 0));

  // Next 7 days strip
  const week = Array.from({ length: 7 }, (_, i) => {
    const iso = addDaysISO(i);
    return { iso, d: toDate(iso), items: upcoming.filter((e) => e.date === iso) };
  });

  return (
    <div className="space-y-7">
      <PageHero
        eyebrow={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
        title={<>{greeting()}{firstName(user?.name) ? `, ${firstName(user?.name)}` : ""}</>}
        lead="Here is what your students will see coming up across your courses."
        actions={<ButtonLink to="/events/new" variant="gold" icon={CalendarPlus}>Create a post</ButtonLink>}
        aside={
          <div className="flex w-full gap-3 md:w-auto">
            <div className="hero-stat"><b><CountUp value={events ? thisWeek.length : 0} /></b><span>posts this week</span></div>
            <div className="hero-stat"><b><CountUp value={courses ? courses.length : 0} /></b><span>courses you teach</span></div>
          </div>
        }
      />

      {error && <Alert>Could not load your posts: {error}</Alert>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat i={0} label="Upcoming posts" value={upcoming.length} loading={!events} sub="From today onwards" icon={CalendarDays} />
        <Stat i={1} label="Next 7 days" value={thisWeek.length} loading={!events} sub="Quizzes, changes, notices" icon={Clock} color="var(--cat-quiz)" />
        <Stat i={2} label="My courses" value={courses?.length ?? 0} loading={!courses} sub="You can post to these" icon={BookOpen} color="var(--cat-holiday)" />
        <Stat i={3} label="Students reached" value={students} loading={!courses} sub="Across all your courses" icon={Users} color="var(--cat-talk)" />
      </div>

      <section className="reveal">
        <SectionTitle title="Quick actions" />
        <div className="grid gap-4 md:grid-cols-3">
          {Object.entries(POST_TYPES).map(([type, t]) => (
            <Link key={type} to={`/events/new?type=${type}`} className="action">
              <span className="icon-tile"><t.icon /></span>
              <span><b>{type === "QUIZ" ? "Schedule a quiz" : type === "CLASS_CHANGE" ? "Change a class" : "Make an announcement"}</b><small>{t.hint}</small></span>
              <span className="arrow"><ArrowRight /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="card reveal p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="display text-lg">The next 7 days</h2>
          <span className="chip chip-acc">{thisWeek.length} scheduled</span>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {week.map(({ iso, d, items }, i) => (
            <div key={iso} className={`rounded-2xl border p-2.5 text-center transition ${i === 0 ? "border-transparent text-white" : "bg-white"}`} style={i === 0 ? { background: "var(--acc-grad)", boxShadow: "0 8px 18px var(--acc-glow)" } : undefined}>
              <p className={`text-[11px] font-bold uppercase tracking-wider ${i === 0 ? "text-white/80" : "faint"}`}>{d.toLocaleDateString("en-IN", { weekday: "short" })}</p>
              <p className="display text-xl">{d.getDate()}</p>
              <div className="mt-1 flex min-h-2 justify-center gap-1">
                {items.slice(0, 4).map((e) => <i key={e.id} className="block h-2 w-2 rounded-full" style={{ background: i === 0 ? "#fff" : typeOf(e.category).color }} title={e.title} />)}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card
          className="reveal lg:col-span-2"
          bodyClass=""
          title="Upcoming posts"
          sub="The next things on your students' calendars"
          action={<ButtonLink to="/events" variant="secondary" size="sm" icon={ListChecks}>View all</ButtonLink>}
        >
          {!events && <SkeletonRows rows={3} />}
          {events && upcoming.length === 0 && (
            <EmptyState icon={CalendarPlus} title="Nothing scheduled" action={<ButtonLink to="/events/new" icon={CalendarPlus}>Create a post</ButtonLink>}>
              Quizzes, class changes and announcements you post will appear here.
            </EmptyState>
          )}
          {upcoming.slice(0, 5).map((ev) => {
            const t = typeOf(ev.category);
            return (
              <div key={ev.id} className={`row ${t.cat}`}>
                <DateBlock date={ev.date} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="row-title">{ev.title}</p>
                    <span className={`chip ${t.cat}`}><span className="dot" />{t.short}</span>
                  </div>
                  <div className="row-meta">
                    <span><Clock /> {timeRange(ev)}</span>
                    {ev.venue && <span><MapPin /> {ev.venue}</span>}
                    <span><Users /> {ev.everyone ? "Everyone" : (ev.courses || []).join(", ")}</span>
                  </div>
                </div>
                <span className="chip chip-plain self-center">{relDay(ev.date)}</span>
              </div>
            );
          })}
        </Card>

        <Card className="reveal" bodyClass="" title="My courses" sub="Students registered in each" action={<ButtonLink to="/courses" variant="ghost" size="sm" iconRight={ArrowRight}>All</ButtonLink>}>
          {!courses && <SkeletonRows rows={3} />}
          {courses && courses.length === 0 && <EmptyState icon={BookOpen}>No courses are linked to your account yet. Please contact the academic section.</EmptyState>}
          <ul className="m-0 list-none p-0">
            {(courses || []).slice(0, 6).map((c) => (
              <li key={c.code} className="row" style={{ display: "block" }}>
                <div className="flex items-center gap-3">
                  <span className="code">{c.code}</span>
                  <span className="min-w-0 flex-1 truncate text-sm" style={{ color: "var(--ink-2)" }}>{c.title}</span>
                  <b className="text-sm">{c.students}</b>
                </div>
                <div className="stat-bar" style={{ "--c": "var(--acc-500)", marginTop: 10 }}><i style={{ width: `${(100 * (c.students || 0)) / maxStudents}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
