import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, format, isSameMonth, isSameDay, isToday, parseISO, isWithinInterval,
} from "date-fns";
import { ChevronLeft, ChevronRight, MapPin, Loader2, AlertTriangle } from "lucide-react";
import { studentApi } from "../../api/studentApi";

const CATEGORY = {
  ACADEMIC: { label: "Academic", dot: "bg-blue-500", chip: "bg-blue-100 text-blue-700", bar: "border-blue-500" },
  EXAM: { label: "Exams", dot: "bg-amber-500", chip: "bg-amber-100 text-amber-700", bar: "border-amber-500" },
  HOLIDAY: { label: "Vacation", dot: "bg-emerald-500", chip: "bg-emerald-100 text-emerald-700", bar: "border-emerald-500" },
  NOCLASS: { label: "No class", dot: "bg-rose-500", chip: "bg-rose-100 text-rose-700", bar: "border-rose-500" },
  SWAP: { label: "Timetable change", dot: "bg-cyan-500", chip: "bg-cyan-100 text-cyan-700", bar: "border-cyan-500" },
  FEST: { label: "Fest", dot: "bg-pink-500", chip: "bg-pink-100 text-pink-700", bar: "border-pink-500" },
  TALK: { label: "Talk", dot: "bg-violet-500", chip: "bg-violet-100 text-violet-700", bar: "border-violet-500" },
};
const FALLBACK = { label: "Other", dot: "bg-gray-400", chip: "bg-gray-100 text-gray-700", bar: "border-gray-400" };
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const catOf = (c) => CATEGORY[c] || FALLBACK;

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
    : events
        .filter((e) => e.s <= endOfMonth(month) && e.en >= startOfMonth(month))
        .sort((a, b) => a.s - b.s);

  const toggle = (c) => setOff(off.includes(c) ? off.filter((x) => x !== c) : [...off, c]);

  if (isLoading)
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-gray-500">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading campus calendar...
      </div>
    );

  if (isError)
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
        <span className="flex items-center gap-2"><AlertTriangle className="h-5 w-5" /> Could not load the campus calendar.</span>
        <button onClick={() => refetch()} className="rounded-lg border border-red-300 px-3 py-1 text-sm hover:bg-red-100">Try again</button>
      </div>
    );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Campus calendar</h1>
        <p className="mt-1 text-sm text-gray-500">Academic dates, exams, vacations and timetable changes for the whole campus.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {Object.entries(CATEGORY).map(([key, c]) => {
          const on = !off.includes(key);
          return (
            <button
              key={key}
              onClick={() => toggle(key)}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                on ? "border-gray-300 bg-white text-gray-800" : "border-transparent bg-gray-100 text-gray-400"
              }`}
            >
              <span className={`h-2.5 w-2.5 rounded-full ${on ? c.dot : "bg-gray-300"}`} /> {c.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <section className="rounded-2xl border bg-white p-4 lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-ink">{format(month, "MMMM yyyy")}</h2>
            <div className="flex items-center gap-1">
              <button onClick={() => setMonth(subMonths(month, 1))} aria-label="Previous month" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={() => { setMonth(startOfMonth(new Date())); setSelected(null); }}
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-brand-600 hover:bg-brand-50"
              >
                Today
              </button>
              <button onClick={() => setMonth(addMonths(month, 1))} aria-label="Next month" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 text-center text-xs font-medium text-gray-400">
            {WEEKDAYS.map((d) => <div key={d} className="py-1">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((day) => {
              const evs = onDay(day);
              const inMonth = isSameMonth(day, month);
              const isSel = selected && isSameDay(day, selected);
              return (
                <button
                  key={day.toISOString()}
                  onClick={() => setSelected(isSel ? null : day)}
                  className={`flex h-14 flex-col items-center rounded-xl border pt-1.5 transition sm:h-16 ${
                    isSel ? "border-brand-500 bg-brand-50" : "border-transparent hover:bg-gray-50"
                  } ${inMonth ? "" : "opacity-40"}`}
                >
                  <span
                    className={`grid h-7 w-7 place-items-center rounded-full text-sm ${
                      isToday(day) ? "bg-ink font-semibold text-white" : "text-gray-800"
                    }`}
                  >
                    {format(day, "d")}
                  </span>
                  <span className="mt-1 flex gap-0.5">
                    {evs.slice(0, 3).map((e) => <span key={e.id} className={`h-1.5 w-1.5 rounded-full ${catOf(e.category).dot}`} />)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-3 lg:col-span-2">
          <h2 className="font-display text-lg font-bold text-ink">
            {selected ? format(selected, "EEEE, d MMMM") : `In ${format(month, "MMMM")}`}
          </h2>
          {list.length === 0 && (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-400">
              {selected ? "Nothing on this day." : "Nothing scheduled this month."}
            </div>
          )}
          {list.map((e) => {
            const c = catOf(e.category);
            const forWhom = e.appliesTo && e.appliesTo !== "All students" ? e.appliesTo : "";
            return (
              <div key={e.id} className={`rounded-xl border border-l-4 bg-white p-4 ${c.bar}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-ink">{e.title}</p>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${c.chip}`}>{c.label}</span>
                </div>
                <p className="mt-1 text-sm text-gray-600">{rangeLabel(e)}</p>
                {forWhom && <p className="mt-0.5 text-sm font-medium text-brand-700">For: {forWhom}</p>}
                {e.category === "SWAP" && e.followsDay && (
                  <p className="mt-0.5 text-sm text-gray-600">Classes follow the {e.followsDay} timetable.</p>
                )}
                {e.venue && (
                  <p className="mt-0.5 flex items-center gap-1 text-sm text-gray-500"><MapPin className="h-3.5 w-3.5" /> {e.venue}</p>
                )}
                {e.description && <p className="mt-2 text-sm text-gray-500">{e.description}</p>}
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}