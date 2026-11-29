import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { ArrowRight, BookOpen, CalendarDays, CalendarOff, Clock, Coffee, MapPin, Repeat, Sparkles } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useStudentData } from "../../context/StudentDataContext";
import { studentApi } from "../../api/studentApi";
import { Alert, Card, EmptyState, PageHero, Stat, firstName as getFirst } from "../../components/ui";
import { catOf, hueFor } from "../../lib/colors";

const DAY_NUM = { Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 };

const iso = (d) => format(d, "yyyy-MM-dd");
const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const within = (item, dateIso) => item.date <= dateIso && (item.endDate || item.date) >= dateIso;

function fmtIn(mins) {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60), m = mins % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

// What kind of day is this date? Normal, no class, or following another weekday's timetable.
function dayPlan(date, campus) {
  const d = iso(date);
  const items = campus.filter((c) => within(c, d));
  const noClass = items.find((c) => c.category === "NOCLASS");
  const swap = items.find((c) => c.category === "SWAP");
  const js = date.getDay();
  let weekday = js === 0 ? 7 : js;
  if (swap && DAY_NUM[swap.followsDay]) weekday = DAY_NUM[swap.followsDay];
  return { noClass, swap, weekday };
}

const slotsFor = (plan, mySlots) =>
  plan.noClass ? [] : mySlots.filter((s) => s.day === plan.weekday).sort((a, b) => a.start.localeCompare(b.start));

function findNext(now, mySlots, campus) {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  for (let i = 0; i < 8; i++) {
    const date = addDays(now, i);
    for (const s of slotsFor(dayPlan(date, campus), mySlots)) {
      if (i === 0 && toMin(s.start) <= nowMin) continue;
      return { slot: s, date, daysAhead: i };
    }
  }
  return null;
}

export default function Today() {
  const { user } = useAuth();
  const { mySlots, courses, events } = useStudentData();
  const { data: campusData } = useQuery({ queryKey: ["campus"], queryFn: studentApi.getCampus });
  const campus = campusData ?? [];

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const plan = dayPlan(now, campus);
  const todays = slotsFor(plan, mySlots);
  const current = todays.find((s) => toMin(s.start) <= nowMin && nowMin < toMin(s.end));
  const next = findNext(now, mySlots, campus);

  const courseOf = (id) => courses.find((c) => c.id === id);
  const firstName = getFirst(user?.name);

  // ----- hero content -----
  let hero;
  if (current) {
    const len = toMin(current.end) - toMin(current.start);
    hero = { label: "Happening now", slot: current, big: fmtIn(toMin(current.end) - nowMin), unit: "left", progress: Math.round((100 * (nowMin - toMin(current.start))) / len) };
  } else if (next) {
    const when =
      next.daysAhead === 0 ? fmtIn(toMin(next.slot.start) - nowMin)
      : next.daysAhead === 1 ? "Tomorrow"
      : format(next.date, "EEEE");
    hero = { label: "Next class", slot: next.slot, big: when, unit: next.daysAhead === 0 ? "to go" : `at ${next.slot.start}`, progress: 0 };
  }

  // ----- coming up: personal events plus campus items in the next 14 days -----
  const todayIso = iso(now);
  const limitIso = iso(addDays(now, 14));
  const upcoming = [
    ...events.map((e) => ({
      key: "e" + e.id, title: e.title, category: e.category, date: e.date, endDate: e.date,
      detail: `${e.start} - ${e.end}${e.venue ? " · " + e.venue : ""}`,
    })),
    ...campus.map((c) => ({
      key: "c" + c.id, title: c.title, category: c.category, date: c.date, endDate: c.endDate || c.date,
      detail: c.category === "SWAP" ? `Follows the ${c.followsDay} timetable` : c.appliesTo && c.appliesTo !== "All students" ? c.appliesTo : "",
    })),
  ]
    .filter((u) => u.endDate >= todayIso && u.date <= limitIso)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 8);

  const whenLabel = (u) => {
    if (u.date <= todayIso) return u.endDate > u.date ? `Until ${format(parseISO(u.endDate), "d MMM")}` : "Today";
    const n = differenceInCalendarDays(parseISO(u.date), now);
    return n === 1 ? "Tomorrow" : `In ${n} days`;
  };

  const heading = plan.noClass ? "No classes today" : todays.length === 0 ? "No classes today" : `${todays.length} ${todays.length === 1 ? "class" : "classes"} today`;
  const doneToday = todays.filter((s) => toMin(s.end) <= nowMin).length;

  return (
    <div className="space-y-7">
      <PageHero
        eyebrow={format(now, "EEEE, d MMMM")}
        title={<>{firstName ? `${firstName}, ` : ""}{heading.charAt(0).toLowerCase() + heading.slice(1)}</>}
        lead={todays.length ? `${doneToday} done · ${todays.length - doneToday} still to go. Have a good day.` : "Enjoy the free time — your upcoming items are below."}
        aside={
          <div className="glass-dark flex w-full items-center gap-5 rounded-3xl p-5 md:w-auto md:min-w-[380px]">
            {hero ? (
              <>
                <div className="countdown-ring" style={{ "--p": hero.progress }}>
                  <div><b>{hero.progress ? `${hero.progress}%` : <Clock size={30} color="#ffd27a" />}</b><span>{hero.progress ? "complete" : ""}</span></div>
                </div>
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: "#ffd27a" }}>
                    {current && <span className="pulse-dot" style={{ "--c": "#4ade80" }} />} {hero.label}
                  </p>
                  <p className="display mt-1 text-3xl leading-none" style={{ color: "#fff" }}>{hero.big}</p>
                  <p className="text-sm" style={{ color: "#b8c6dd" }}>{hero.unit}</p>
                  <p className="mt-3 truncate font-semibold" style={{ color: "#fff" }}>{courseOf(hero.slot.courseId)?.name}</p>
                  <p className="flex flex-wrap items-center gap-x-3 text-sm" style={{ color: "#b8c6dd" }}>
                    <span>{hero.slot.start} – {hero.slot.end}</span>
                    <span className="flex items-center gap-1"><MapPin size={14} /> {hero.slot.room}</span>
                  </p>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-4">
                <span className="icon-tile solid"><Coffee /></span>
                <div><p className="display text-xl" style={{ color: "#fff" }}>Nothing coming up</p><p className="text-sm" style={{ color: "#b8c6dd" }}>No upcoming classes this week.</p></div>
              </div>
            )}
          </div>
        }
      />

      {plan.noClass && <Alert tone="bad" icon={CalendarOff}>{plan.noClass.title}. There are no classes today.</Alert>}
      {plan.swap && <div className="alert alert-cat"><Repeat /> <div>Today follows the <b>{plan.swap.followsDay}</b> timetable.</div></div>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat i={0} label="Classes today" value={todays.length} sub={todays.length ? `${doneToday} finished` : "A free day"} icon={Clock} progress={todays.length ? (100 * doneToday) / todays.length : 0} />
        <Stat i={1} label="Classes this week" value={mySlots.length} sub="Core and electives" icon={BookOpen} color="var(--cat-class)" />
        <Stat i={2} label="Coming up" value={upcoming.length} sub="In the next 14 days" icon={Sparkles} color="var(--cat-quiz)" />
        <Stat i={3} label="Courses" value={courses.length} sub="On your timetable" icon={CalendarDays} color="var(--cat-talk)" />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="reveal lg:col-span-3" title="Today's timeline" sub={format(now, "EEEE, d MMMM")} action={<Link to="/week" className="btn btn-ghost btn-sm"><span className="label">Full week</span><ArrowRight className="i-move" /></Link>}>
          {todays.length === 0 ? (
            <EmptyState icon={Coffee} title={plan.noClass ? "No classes today" : "No classes scheduled"}>Your timeline will fill up on days with classes.</EmptyState>
          ) : (
            <ol className="tl m-0 list-none p-0">
              {todays.map((s, i) => {
                const past = toMin(s.end) <= nowMin;
                const live = s === current;
                const h = hueFor(courses, s.courseId);
                return (
                  <li key={i} className={`tl-item rise ${past ? "past" : ""} ${live ? "live" : ""}`} style={{ "--i": i, "--h": h }}>
                    <div className="tl-time"><b>{s.start}</b><span>{s.end}</span></div>
                    <div className="tl-rail"><i /></div>
                    <div className="tl-card" style={{ "--h": h }}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold">{courseOf(s.courseId)?.name}</p>
                        {live ? <span className="chip chip-ok"><span className="pulse-dot" style={{ width: 7, height: 7 }} /> Now</span> : past ? <span className="chip chip-plain">Done</span> : null}
                      </div>
                      <p className="mt-1 flex items-center gap-3 text-sm muted">
                        <span className="code" style={{ fontSize: 11 }}>{courseOf(s.courseId)?.code}</span>
                        <span className="flex items-center gap-1"><MapPin size={14} /> {s.room}</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>

        <Card className="reveal lg:col-span-2" bodyClass="" title="Coming up" sub="Next 14 days" action={<Link to="/campus" className="btn btn-ghost btn-sm"><span className="label">Campus</span><ArrowRight className="i-move" /></Link>}>
          {upcoming.length === 0 ? (
            <EmptyState icon={Sparkles}>Nothing in the next two weeks.</EmptyState>
          ) : (
            <ul className="m-0 list-none p-0">
              {upcoming.map((u, idx) => {
                const shown = parseISO(u.date <= todayIso ? todayIso : u.date);
                const c = catOf(u.category);
                return (
                  <li key={u.key} className={`row ${c.cat} rise`} style={{ "--i": idx, alignItems: "center", padding: "13px 20px" }}>
                    <div className="date" style={{ width: 50 }}>
                      <span className="date-m" style={{ background: c.color }}>{format(shown, "MMM")}</span>
                      <span className="date-d" style={{ fontSize: 19 }}>{format(shown, "d")}</span>
                      <span className="date-w">{format(shown, "EEE")}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{u.title}</p>
                      <p className="mt-0.5 flex items-center gap-2 text-xs muted">
                        <span className={`chip ${c.cat}`} style={{ padding: "1px 8px", fontSize: 11 }}><span className="dot" />{c.label}</span>
                        {u.detail && <span className="truncate">{u.detail}</span>}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-bold" style={{ color: "var(--acc-700)" }}>{whenLabel(u)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
