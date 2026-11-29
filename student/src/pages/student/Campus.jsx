import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, format, isSameMonth, isSameDay, isToday, parseISO, isWithinInterval,
} from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, RefreshCw, Users, X } from "lucide-react";
import { studentApi } from "../../api/studentApi";
import { Alert, Button, EmptyState, PageHero } from "../../components/ui";
import { CAMPUS_KEYS, catOf } from "../../lib/colors";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function rangeLabel(e) {
  const s = parseISO(e.date);
  if (!e.endDate || e.endDate === e.date) return format(s, "EEE, d MMM yyyy");
  return `${format(s, "EEE d MMM")} to ${format(parseISO(e.endDate), "EEE d MMM yyyy")}`;
}

export default function Campus() {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["campus"], queryFn: studentApi.getCampus });
  const [month, setMonth] = useState(startOfMonth(new Date()));
  const [selected, setSelected] = useState(null);
  const [off, setOff] = useState([]);
  const [dir, setDir] = useState(0);

  const events = useMemo(
    () =>
      (data ?? [])
        .map((e) => ({ ...e, s: parseISO(e.date), en: parseISO(e.endDate || e.date) }))
        .filter((e) => !off.includes(e.category)),
    [data, off]
  );

  const onDay = (day) => events.filter((e) => isWithinInterval(day, { start: e.s, end: e.en }));

  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  });

  const list = selected
    ? onDay(selected)
    : events.filter((e) => e.s <= endOfMonth(month) && e.en >= startOfMonth(month)).sort((a, b) => a.s - b.s);

  const toggle = (c) => setOff(off.includes(c) ? off.filter((x) => x !== c) : [...off, c]);
  const go = (n) => { setDir(n); setMonth(n > 0 ? addMonths(month, 1) : subMonths(month, 1)); setSelected(null); };
  const monthCount = events.filter((e) => e.s <= endOfMonth(month) && e.en >= startOfMonth(month)).length;

  const hero = (
    <PageHero
      eyebrow="Whole campus"
      title="Campus calendar"
      lead="Academic dates, exams, vacations and timetable changes for the whole campus."
      aside={<div className="hero-stat"><b>{isLoading ? "–" : monthCount}</b><span>items in {format(month, "MMMM")}</span></div>}
    />
  );

  if (isLoading)
    return (
      <div className="space-y-6">
        {hero}
        <div className="grid gap-6 lg:grid-cols-5"><div className="skel lg:col-span-3" style={{ height: 520, borderRadius: 20 }} /><div className="skel lg:col-span-2" style={{ height: 520, borderRadius: 20 }} /></div>
      </div>
    );

  if (isError)
    return (
      <div className="space-y-6">
        {hero}
        <Alert action={<Button variant="secondary" size="sm" icon={RefreshCw} iconClass="i-spin" onClick={() => refetch()}>Try again</Button>}>Could not load the campus calendar.</Alert>
      </div>
    );

  return (
    <div className="space-y-6">
      {hero}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter categories">
        {CAMPUS_KEYS.map((key) => {
          const c = catOf(key);
          const on = !off.includes(key);
          return (
            <button key={key} onClick={() => toggle(key)} className={`filter-chip ${on ? "" : "off"}`} style={{ "--c": c.color }} aria-pressed={on}>
              <span className="dot" /> {c.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="card p-4 sm:p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="display text-2xl">{format(month, "MMMM")} <span className="faint">{format(month, "yyyy")}</span></h2>
            <div className="flex items-center gap-1.5">
              <Button variant="secondary" size="sm" icon={ChevronLeft} iconClass="" onClick={() => go(-1)} aria-label="Previous month" />
              <Button variant="soft" size="sm" onClick={() => { setDir(0); setMonth(startOfMonth(new Date())); setSelected(null); }}>Today</Button>
              <Button variant="secondary" size="sm" icon={ChevronRight} iconClass="" onClick={() => go(1)} aria-label="Next month" />
            </div>
          </div>

          <div className="cal-grid">
            {WEEKDAYS.map((d) => <div key={d} className="cal-wd">{d}</div>)}
          </div>
          <div key={format(month, "yyyy-MM")} className="cal-grid" style={{ animation: `${dir === 0 ? "rise" : "page-in"} 420ms var(--ease-out) both` }}>
            {days.map((day) => {
              const evs = onDay(day);
              const inMonth = isSameMonth(day, month);
              const isSel = selected && isSameDay(day, selected);
              return (
                <button
                  key={day.toISOString()}
                  onClick={() => setSelected(isSel ? null : day)}
                  className={`cal-day ${inMonth ? "" : "out"} ${isSel ? "sel" : ""} ${isToday(day) ? "today" : ""}`}
                  aria-pressed={!!isSel}
                  aria-label={`${format(day, "d MMMM")}${evs.length ? `, ${evs.length} items` : ""}`}
                >
                  <span className="cal-num">{format(day, "d")}</span>
                  {evs.slice(0, 2).map((e) => <span key={e.id} className="cal-pill" style={{ "--c": catOf(e.category).color }}>{e.title}</span>)}
                  {evs.length > 2 && <span className="cal-more">+{evs.length - 2} more</span>}
                  <span className="cal-dots">{evs.slice(0, 3).map((e) => <i key={e.id} style={{ "--c": catOf(e.category).color }} />)}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="display text-lg">{selected ? format(selected, "EEEE, d MMMM") : `In ${format(month, "MMMM")}`}</h2>
            {selected && <Button variant="ghost" size="sm" icon={X} onClick={() => setSelected(null)}>Clear</Button>}
          </div>
          {list.length === 0 && (
            <div className="card"><EmptyState icon={CalendarDays}>{selected ? "Nothing on this day." : "Nothing scheduled this month."}</EmptyState></div>
          )}
          {list.map((e, i) => {
            const c = catOf(e.category);
            const Icon = c.icon;
            const forWhom = e.appliesTo && e.appliesTo !== "All students" ? e.appliesTo : "";
            return (
              <div key={e.id} className={`card card-hover rise overflow-hidden ${c.cat}`} style={{ "--i": i }}>
                <div className="flex gap-4 p-4" style={{ borderLeft: `4px solid ${c.color}` }}>
                  <div className="icon-tile" style={{ background: `color-mix(in srgb, ${c.color} 12%, #fff)`, color: c.color }}><Icon /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold">{e.title}</p>
                      <span className={`chip ${c.cat} shrink-0`}><span className="dot" />{c.label}</span>
                    </div>
                    <p className="mt-1 text-sm" style={{ color: "var(--ink-2)" }}>{rangeLabel(e)}</p>
                    {forWhom && <p className="mt-1 flex items-center gap-1 text-sm font-semibold" style={{ color: "var(--acc-700)" }}><Users size={14} /> For: {forWhom}</p>}
                    {e.category === "SWAP" && e.followsDay && <p className="mt-1 text-sm muted">Classes follow the <b>{e.followsDay}</b> timetable.</p>}
                    {e.venue && <p className="mt-1 flex items-center gap-1 text-sm muted"><MapPin size={14} /> {e.venue}</p>}
                    {e.description && <p className="mt-2 text-sm muted">{e.description}</p>}
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
