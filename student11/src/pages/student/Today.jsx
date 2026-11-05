import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { MapPin, CalendarOff, Repeat } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useStudentData } from "../../context/StudentDataContext";
import { studentApi } from "../../api/studentApi";

const DAY_NUM = { Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 };
const PALETTE = [
  "border-blue-500 bg-blue-50",
  "border-emerald-500 bg-emerald-50",
  "border-violet-500 bg-violet-50",
  "border-orange-500 bg-orange-50",
  "border-cyan-500 bg-cyan-50",
  "border-rose-500 bg-rose-50",
  "border-lime-500 bg-lime-50",
];
const DOT = {
  ACADEMIC: "bg-blue-500", EXAM: "bg-amber-500", HOLIDAY: "bg-emerald-500", NOCLASS: "bg-rose-500",
  SWAP: "bg-cyan-500", FEST: "bg-pink-500", TALK: "bg-violet-500", QUIZ: "bg-amber-500",
};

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
  const colorOf = (id) => PALETTE[Math.max(0, courses.findIndex((c) => c.id === id)) % PALETTE.length];
  const firstName = user?.name?.split(" ")[0] ?? "";

  // ----- hero content -----
  let hero;
  if (current) {
    hero = {
      label: "Now",
      slot: current,
      big: `${fmtIn(toMin(current.end) - nowMin)} left`,
    };
  } else if (next) {
    const when =
      next.daysAhead === 0 ? `in ${fmtIn(toMin(next.slot.start) - nowMin)}`
      : next.daysAhead === 1 ? "Tomorrow"
      : format(next.date, "EEEE");
    hero = { label: "Next class", slot: next.slot, big: when, atDay: next.daysAhead > 0 };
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

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">{format(now, "EEEE, d MMMM")}</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {firstName ? `${firstName}, ` : ""}{heading.charAt(0).toLowerCase() + heading.slice(1)}
        </h1>
      </div>

      {plan.noClass && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <CalendarOff className="h-4 w-4 shrink-0" /> {plan.noClass.title}. There are no classes today.
        </div>
      )}
      {plan.swap && (
        <div className="flex items-center gap-2 rounded-xl border border-cyan-200 bg-cyan-50 p-3 text-sm text-cyan-900">
          <Repeat className="h-4 w-4 shrink-0" /> Today follows the {plan.swap.followsDay} timetable.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          {/* Hero */}
          <section className="rounded-2xl bg-ink p-6 text-white">
            {hero ? (
              <>
                <p className="text-sm font-medium text-brand-200">{hero.label}</p>
                <p className="mt-3 font-display text-5xl font-bold leading-none tracking-tight sm:text-6xl">{hero.big}</p>
                <p className="mt-5 text-xl font-semibold">{courseOf(hero.slot.courseId)?.name}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-gray-300">
                  <span>{hero.atDay ? `${hero.slot.start} - ${hero.slot.end}` : `${hero.slot.start} - ${hero.slot.end}`}</span>
                  <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {hero.slot.room}</span>
                </p>
              </>
            ) : (
              <>
                <p className="font-display text-3xl font-bold">Nothing coming up</p>
                <p className="mt-2 text-sm text-gray-300">You have no upcoming classes this week.</p>
              </>
            )}
          </section>

          {/* Timeline */}
          <section>
            <h2 className="mb-3 font-display text-lg font-bold">Today</h2>
            {todays.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
                {plan.noClass ? "No classes today." : "No classes scheduled for today."}
              </div>
            ) : (
              <ol className="space-y-2">
                {todays.map((s, i) => {
                  const past = toMin(s.end) <= nowMin;
                  const live = s === current;
                  return (
                    <li key={i} className={`flex gap-4 ${past ? "opacity-50" : ""}`}>
                      <div className="w-14 shrink-0 pt-3 text-right">
                        <p className="font-display text-lg font-bold leading-none">{s.start}</p>
                        <p className="mt-1 text-xs text-gray-500">{s.end}</p>
                      </div>
                      <div className={`flex-1 rounded-xl border-l-4 p-3 ${colorOf(s.courseId)} ${live ? "ring-2 ring-ink" : ""}`}>
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-ink">{courseOf(s.courseId)?.name}</p>
                          {live && <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-medium text-white">Now</span>}
                        </div>
                        <p className="mt-0.5 flex items-center gap-1 text-sm text-gray-600"><MapPin className="h-3.5 w-3.5" /> {s.room}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        {/* Coming up */}
        <section className="lg:col-span-2">
          <h2 className="mb-3 font-display text-lg font-bold">Coming up</h2>
          {upcoming.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
              Nothing in the next two weeks.
            </div>
          ) : (
            <ul className="divide-y rounded-xl border bg-white">
              {upcoming.map((u) => {
                const shown = parseISO(u.date <= todayIso ? todayIso : u.date);
                return (
                  <li key={u.key} className="flex items-center gap-3 p-3">
                    <div className="w-11 shrink-0 text-center">
                      <p className="font-display text-xl font-bold leading-none">{format(shown, "d")}</p>
                      <p className="mt-0.5 text-xs text-gray-500">{format(shown, "EEE")}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 font-medium text-ink">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[u.category] || "bg-gray-400"}`} />
                        <span className="truncate">{u.title}</span>
                      </p>
                      {u.detail && <p className="truncate text-sm text-gray-500">{u.detail}</p>}
                    </div>
                    <span className="shrink-0 text-xs font-medium text-gray-500">{whenLabel(u)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}