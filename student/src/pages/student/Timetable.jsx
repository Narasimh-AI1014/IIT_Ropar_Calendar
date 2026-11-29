import { addDays, differenceInCalendarDays, format, parseISO, startOfWeek } from "date-fns";
import { BookOpen, CalendarDays, Clock, MapPin } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useStudentData } from "../../context/StudentDataContext";
import { EmptyState, PageHero, SectionTitle, Stat, firstName as getFirst } from "../../components/ui";
import { catOf, hueFor } from "../../lib/colors";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const START_HOUR = 8;
const END_HOUR = 18;
const HOUR_HEIGHT = 80;

const toMinutes = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

function countdown(dateStr) {
  const n = differenceInCalendarDays(parseISO(dateStr), new Date());
  if (n < 0) return "Past";
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  return `In ${n} days`;
}

export default function Timetable() {
  const { user } = useAuth();
  const { mySlots, courses, events } = useStudentData();

  const now = new Date();
  const todayDow = now.getDay(); // 1 = Monday
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const monday = startOfWeek(now, { weekStartsOn: 1 });

  const courseOf = (id) => courses.find((c) => c.id === id);

  const hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);
  const gridHeight = (END_HOUR - START_HOUR) * HOUR_HEIGHT;

  const greeting = now.getHours() < 12 ? "Good morning" : now.getHours() < 17 ? "Good afternoon" : "Good evening";
  const firstName = getFirst(user?.name);

  const todaysSlots = mySlots.filter((s) => s.day === todayDow).sort((a, b) => a.start.localeCompare(b.start));
  const nextSlot = todaysSlots.find((s) => toMinutes(s.start) > nowMinutes);

  const sortedEvents = [...events].sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = sortedEvents.filter((e) => differenceInCalendarDays(parseISO(e.date), now) >= 0);
  const nextEvent = upcoming[0];

  const showNowLine = todayDow >= 1 && todayDow <= 5 && nowMinutes >= START_HOUR * 60 && nowMinutes <= END_HOUR * 60;
  const nowTop = ((nowMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT;
  const hoursThisWeek = Math.round(mySlots.reduce((a, s) => a + toMinutes(s.end) - toMinutes(s.start), 0) / 6) / 10;
  const myCourseIds = [...new Set(mySlots.map((s) => s.courseId))];

  return (
    <div className="space-y-7">
      <PageHero
        eyebrow={format(now, "EEEE, d MMMM yyyy")}
        title={<>{greeting}{firstName ? `, ${firstName}` : ""}</>}
        lead={todaysSlots.length === 0 ? "No classes today. Enjoy the free time." : `You have ${todaysSlots.length} ${todaysSlots.length === 1 ? "class" : "classes"} today.`}
        aside={
          <div className="flex gap-3">
            <div className="hero-stat"><b>{mySlots.length}</b><span>classes this week</span></div>
            <div className="hero-stat"><b>{hoursThisWeek}</b><span>hours of teaching</span></div>
          </div>
        }
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat i={0} label="Next class" value={nextSlot ? courseOf(nextSlot.courseId)?.name : "Done for today"} sub={nextSlot ? `${nextSlot.start} · ${nextSlot.room}` : "No more classes today"} icon={Clock} />
        <Stat i={1} label="Classes this week" value={mySlots.length} sub="From your core and electives" icon={BookOpen} color="var(--cat-class)" />
        <Stat i={2} label="Next event" value={nextEvent ? nextEvent.title : "Nothing planned"} sub={nextEvent ? countdown(nextEvent.date) : "You are all caught up"} icon={CalendarDays} color="var(--cat-event)" />
      </section>

      {/* Weekly grid */}
      <section className="reveal">
        <SectionTitle title="This week">
          <span className="chip chip-acc">{format(monday, "d MMM")} – {format(addDays(monday, 4), "d MMM")}</span>
        </SectionTitle>
        <div className="card overflow-x-auto">
          <div className="wk min-w-[720px]">
            <div className="wk-head">
              <div className="w-16 shrink-0" />
              {DAYS.map((d, i) => (
                <div key={d} className={`wk-day ${i + 1 === todayDow ? "today" : ""}`}>
                  <span>{d}</span>
                  <b>{format(addDays(monday, i), "d")}</b>
                </div>
              ))}
            </div>

            <div className="flex">
              <div className="relative w-16 shrink-0" style={{ height: gridHeight }}>
                {hours.map((h, i) => (
                  <span key={h} className="absolute right-3 -translate-y-1/2 text-xs font-semibold faint" style={{ top: i * HOUR_HEIGHT, display: i === 0 ? "none" : "block" }}>
                    {String(h).padStart(2, "0")}:00
                  </span>
                ))}
              </div>

              {DAYS.map((_, dayIndex) => {
                const isToday = dayIndex + 1 === todayDow;
                return (
                  <div key={dayIndex} className={`wk-col ${isToday ? "today" : ""}`} style={{ height: gridHeight }}>
                    {hours.map((h, i) => <div key={h} className="wk-line" style={{ top: i * HOUR_HEIGHT }} />)}
                    {isToday && showNowLine && <div className="wk-now" style={{ top: nowTop }} aria-label="Current time" />}
                    {mySlots
                      .filter((s) => s.day === dayIndex + 1)
                      .map((s, i) => {
                        const top = ((toMinutes(s.start) - START_HOUR * 60) / 60) * HOUR_HEIGHT;
                        const height = ((toMinutes(s.end) - toMinutes(s.start)) / 60) * HOUR_HEIGHT;
                        const course = courseOf(s.courseId);
                        return (
                          <div key={i} className="slot" style={{ top: top + 2, height: height - 5, "--h": hueFor(courses, s.courseId) }} title={`${course?.name} · ${s.start}-${s.end} · ${s.room}`}>
                            <b>{course?.name}</b>
                            <span>{s.start} – {s.end}</span>
                            <span className="flex items-center gap-1"><MapPin size={11} /> {s.room}</span>
                          </div>
                        );
                      })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        {myCourseIds.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            {myCourseIds.map((id) => (
              <span key={id} className="flex items-center gap-2 text-sm" style={{ color: "var(--ink-2)" }}>
                <i className="course-dot" style={{ "--h": hueFor(courses, id) }} /> {courseOf(id)?.code} · {courseOf(id)?.name}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Events */}
      <section className="reveal">
        <SectionTitle title="Upcoming events" />
        {sortedEvents.length === 0 && (
          <div className="card"><EmptyState icon={CalendarDays} title="No events yet">New quizzes and events will appear here.</EmptyState></div>
        )}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sortedEvents.map((e, i) => {
            const cat = catOf(e.category);
            const Icon = cat.icon;
            const cd = countdown(e.date);
            return (
              <div key={e.id} className={`card card-hover rise flex items-start gap-4 p-4 ${cat.cat}`} style={{ "--i": i }}>
                <div className="icon-tile" style={{ background: `color-mix(in srgb, ${cat.color} 12%, #fff)`, color: cat.color, width: 48, height: 48 }}><Icon /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate font-semibold">{e.title}</p>
                    <span className={`chip ${cat.cat} shrink-0`}><span className="dot" />{cat.label}</span>
                  </div>
                  <p className="mt-1 text-sm" style={{ color: "var(--ink-2)" }}>{format(parseISO(e.date), "EEE, d MMM")} · {e.start} – {e.end}</p>
                  {e.venue && <p className="mt-0.5 flex items-center gap-1 text-sm muted"><MapPin size={14} /> {e.venue}</p>}
                  <span className={`chip mt-2 ${cd === "Past" ? "chip-plain" : "chip-acc"}`}>{cd}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
