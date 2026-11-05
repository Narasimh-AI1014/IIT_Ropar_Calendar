import { addDays, differenceInCalendarDays, format, parseISO, startOfWeek } from "date-fns";
import { ClipboardList, PartyPopper, CalendarDays, MapPin, Clock, BookOpen } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useStudentData } from "../../context/StudentDataContext";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const START_HOUR = 8;
const END_HOUR = 18;
const HOUR_HEIGHT = 84;

const PALETTE = [
  "bg-blue-50 border-blue-500 text-blue-900",
  "bg-emerald-50 border-emerald-500 text-emerald-900",
  "bg-violet-50 border-violet-500 text-violet-900",
  "bg-orange-50 border-orange-500 text-orange-900",
  "bg-cyan-50 border-cyan-500 text-cyan-900",
  "bg-rose-50 border-rose-500 text-rose-900",
  "bg-lime-50 border-lime-500 text-lime-900",
];

const CATEGORY = {
  FEST: { icon: PartyPopper, badge: "bg-pink-100 text-pink-700", tile: "bg-pink-50 text-pink-600", label: "Fest" },
  QUIZ: { icon: ClipboardList, badge: "bg-amber-100 text-amber-700", tile: "bg-amber-50 text-amber-600", label: "Quiz" },
  DEFAULT: { icon: CalendarDays, badge: "bg-blue-100 text-blue-700", tile: "bg-blue-50 text-blue-600", label: "Event" },
};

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

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
        <Icon className="h-4 w-4 text-brand-500" /> {label}
      </div>
      <p className="mt-2 truncate text-xl font-bold text-gray-900">{value}</p>
      {sub && <p className="truncate text-xs text-gray-500">{sub}</p>}
    </div>
  );
}

export default function Timetable() {
  const { user } = useAuth();
  const { mySlots, courses, events } = useStudentData();

  const now = new Date();
  const todayDow = now.getDay(); // 1 = Monday
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const monday = startOfWeek(now, { weekStartsOn: 1 });

  const courseOf = (id) => courses.find((c) => c.id === id);
  const colorOf = (courseId) => {
    const index = courses.findIndex((c) => c.id === courseId);
    return PALETTE[index % PALETTE.length];
  };

  const hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);
  const gridHeight = (END_HOUR - START_HOUR) * HOUR_HEIGHT;

  const greeting = now.getHours() < 12 ? "Good morning" : now.getHours() < 17 ? "Good afternoon" : "Good evening";
  const firstName = user?.name?.split(" ")[0] ?? "";

  const todaysSlots = mySlots.filter((s) => s.day === todayDow).sort((a, b) => a.start.localeCompare(b.start));
  const nextSlot = todaysSlots.find((s) => toMinutes(s.start) > nowMinutes);

  const sortedEvents = [...events].sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = sortedEvents.filter((e) => differenceInCalendarDays(parseISO(e.date), now) >= 0);
  const nextEvent = upcoming[0];

  const showNowLine = todayDow >= 1 && todayDow <= 5 && nowMinutes >= START_HOUR * 60 && nowMinutes <= END_HOUR * 60;
  const nowTop = ((nowMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT;

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <section className="rounded-3xl bg-gradient-to-br from-brand-600 to-brand-700 p-6 text-white shadow-sm">
        <p className="text-sm text-brand-100">{format(now, "EEEE, d MMMM yyyy")}</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
          {greeting}, {firstName}
        </h1>
        <p className="mt-2 text-sm text-brand-100">
          {todaysSlots.length === 0
            ? "No classes today. Enjoy the free time."
            : `You have ${todaysSlots.length} ${todaysSlots.length === 1 ? "class" : "classes"} today.`}
        </p>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          icon={Clock}
          label="Next class"
          value={nextSlot ? courseOf(nextSlot.courseId)?.name : "Done for today"}
          sub={nextSlot ? `${nextSlot.start} · ${nextSlot.room}` : "No more classes today"}
        />
        <StatCard icon={BookOpen} label="Classes this week" value={mySlots.length} sub="From your core and electives" />
        <StatCard
          icon={CalendarDays}
          label="Next event"
          value={nextEvent ? nextEvent.title : "Nothing planned"}
          sub={nextEvent ? countdown(nextEvent.date) : "You are all caught up"}
        />
      </section>

      {/* Weekly grid */}
      <section>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">This week</h2>
        <div className="overflow-x-auto rounded-3xl border border-gray-200 bg-white shadow-sm">
          <div className="min-w-[680px]">
            <div className="flex border-b border-gray-200 bg-gray-50/70">
              <div className="w-14 shrink-0" />
              {DAYS.map((d, i) => {
                const isToday = i + 1 === todayDow;
                return (
                  <div key={d} className="flex-1 py-3 text-center">
                    <p className={`text-xs font-medium ${isToday ? "text-brand-600" : "text-gray-500"}`}>{d}</p>
                    <p
                      className={`mx-auto mt-0.5 grid h-7 w-7 place-items-center rounded-full text-sm font-semibold ${
                        isToday ? "bg-brand-600 text-white" : "text-gray-800"
                      }`}
                    >
                      {format(addDays(monday, i), "d")}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex">
              <div className="relative w-14 shrink-0" style={{ height: gridHeight }}>
                {hours.map((h, i) => (
                  <span
                    key={h}
                    className="absolute right-2 -translate-y-1/2 text-xs text-gray-400"
                    style={{ top: i * HOUR_HEIGHT, display: i === 0 ? "none" : "block" }}
                  >
                    {String(h).padStart(2, "0")}:00
                  </span>
                ))}
              </div>

              {DAYS.map((_, dayIndex) => {
                const isToday = dayIndex + 1 === todayDow;
                return (
                  <div
                    key={dayIndex}
                    className={`relative flex-1 border-l border-gray-200 ${isToday ? "bg-brand-50/40" : ""}`}
                    style={{ height: gridHeight }}
                  >
                    {hours.map((h, i) => (
                      <div
                        key={h}
                        className="absolute left-0 right-0 border-t border-gray-100"
                        style={{ top: i * HOUR_HEIGHT }}
                      />
                    ))}

                    {isToday && showNowLine && (
                      <div className="absolute left-0 right-0 z-10" style={{ top: nowTop }}>
                        <div className="relative border-t-2 border-red-500">
                          <span className="absolute -left-1 -top-[5px] h-2 w-2 rounded-full bg-red-500" />
                        </div>
                      </div>
                    )}

                    {mySlots
                      .filter((s) => s.day === dayIndex + 1)
                      .map((s, i) => {
                        const top = ((toMinutes(s.start) - START_HOUR * 60) / 60) * HOUR_HEIGHT;
                        const height = ((toMinutes(s.end) - toMinutes(s.start)) / 60) * HOUR_HEIGHT;
                        const course = courseOf(s.courseId);
                        return (
                          <div
                            key={i}
                            className={`absolute left-1 right-1 overflow-hidden rounded-xl border-l-4 p-2 text-xs shadow-sm transition hover:shadow-md ${colorOf(
                              s.courseId
                            )}`}
                            style={{ top, height: height - 3 }}
                            title={`${course?.name} · ${s.start}-${s.end} · ${s.room}`}
                          >
                            <p className="font-semibold leading-tight">{course?.name}</p>
                            <p className="mt-0.5 opacity-80">
                              {s.start} - {s.end} · {s.room}
                            </p>
                          </div>
                        );
                      })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Events */}
      <section>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Upcoming events</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {sortedEvents.length === 0 && (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-400 sm:col-span-2">
              No events yet. New quizzes and events will appear here.
            </div>
          )}
          {sortedEvents.map((e) => {
            const cat = CATEGORY[e.category] || CATEGORY.DEFAULT;
            const Icon = cat.icon;
            return (
              <div
                key={e.id}
                className="flex items-start gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md"
              >
                <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${cat.tile}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate font-semibold text-gray-900">{e.title}</p>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${cat.badge}`}>
                      {cat.label}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-gray-600">
                    {format(parseISO(e.date), "EEE, d MMM")} · {e.start} - {e.end}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-sm text-gray-500">
                    <MapPin className="h-3.5 w-3.5" /> {e.venue}
                  </p>
                  <p className="mt-2 text-xs font-semibold text-brand-600">{countdown(e.date)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}