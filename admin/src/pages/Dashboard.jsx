import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, CalendarOff, CalendarPlus, ClipboardList, Landmark, Repeat, Upload, Users } from "lucide-react";
import { campusApi } from "../api/campusApi";
import { useAuth } from "../context/AuthContext";
import {
  Alert, ButtonLink, Card, DateBlock, EmptyState, PageHero, SectionTitle, SkeletonRows, Stat,
  addDaysISO, firstName, greeting, longDate, relDay, todayISO,
} from "../components/ui";
import { CAMPUS_CATEGORIES, campusCat } from "../lib/campusCategories";

const QUICK = [
  { to: "/import", icon: Upload, title: "Import a file", text: "Timetable, exams, events or quizzes" },
  { to: "/campus", icon: Landmark, title: "Campus calendar", text: "Academic dates, holidays, swaps" },
  { to: "/events/new", icon: CalendarPlus, title: "Create an event", text: "For everyone, courses or a batch" },
];

/* Animated SVG donut of items per category. */
function Donut({ data, total }) {
  const R = 54, C = 2 * Math.PI * R;
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), 60); return () => clearTimeout(t); }, []);
  let acc = 0;
  return (
    <svg className="donut" viewBox="0 0 140 140" width="168" height="168" role="img" aria-label="Campus items by category">
      <circle cx="70" cy="70" r={R} fill="none" stroke="#edf0f5" strokeWidth="18" />
      {data.map((d) => {
        const len = total ? (d.n / total) * C : 0;
        const el = (
          <circle key={d.key} className="seg" cx="70" cy="70" r={R} fill="none" stroke={d.color} strokeWidth="18"
            strokeDasharray={`${len} ${C - len}`} strokeDashoffset={on ? -acc : C} transform="rotate(-90 70 70)" strokeLinecap="butt">
            <title>{`${d.label}: ${d.n}`}</title>
          </circle>
        );
        acc += len;
        return el;
      })}
      <text x="70" y="66" textAnchor="middle" style={{ font: "700 26px var(--font-display)", fill: "var(--ink)" }}>{total}</text>
      <text x="70" y="86" textAnchor="middle" style={{ font: "600 11px var(--font-sans)", fill: "var(--faint)" }}>items</text>
    </svg>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    campusApi.list().then(setItems).catch((e) => { setItems([]); setError(e.response?.data?.message || e.message); });
  }, []);

  const today = todayISO();
  const all = items || [];
  const upcoming = useMemo(() => all.filter((i) => (i.endDate || i.date) >= today).sort((a, b) => a.date.localeCompare(b.date)), [all, today]);
  const exams = upcoming.filter((i) => i.category === "EXAM").length;
  const breaks = upcoming.filter((i) => i.category === "HOLIDAY" || i.category === "NOCLASS").length;
  const swaps = upcoming.filter((i) => i.category === "SWAP" && i.date <= addDaysISO(30)).length;
  const next = upcoming[0];

  const byCat = Object.entries(CAMPUS_CATEGORIES)
    .map(([key, c]) => ({ key, label: c.label, color: c.color, n: all.filter((i) => i.category === key).length }))
    .filter((d) => d.n > 0);

  // Items per month: previous 2 months, this month and the next 3.
  const months = Array.from({ length: 6 }, (_, k) => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 2 + k);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return { key, label: d.toLocaleDateString("en-IN", { month: "short" }), n: all.filter((i) => i.date.slice(0, 7) === key).length, now: k === 2 };
  });
  const maxM = Math.max(1, ...months.map((m) => m.n));

  return (
    <div className="space-y-7">
      <PageHero
        eyebrow="Administration"
        title={<>{greeting()}{firstName(user?.name) ? `, ${firstName(user?.name)}` : ""}</>}
        lead={next ? <>Next on the campus calendar: <b style={{ color: "#fff" }}>{next.title}</b> · {longDate(next.date)}</> : "Overview of the institute academic calendar."}
        actions={<><ButtonLink to="/import" variant="glass" icon={Upload}>Import</ButtonLink><ButtonLink to="/events/new" variant="gold" icon={CalendarPlus}>New event</ButtonLink></>}
      />

      {error && <Alert>Could not load the campus calendar: {error}</Alert>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat i={0} label="Upcoming dates" value={upcoming.length} loading={!items} sub="On the campus calendar" icon={CalendarDays} progress={all.length ? (100 * upcoming.length) / all.length : 0} />
        <Stat i={1} label="Exam periods" value={exams} loading={!items} sub="Still ahead" icon={ClipboardList} color="var(--cat-exam)" />
        <Stat i={2} label="Holidays & no-class" value={breaks} loading={!items} sub="Still ahead" icon={CalendarOff} color="var(--cat-holiday)" />
        <Stat i={3} label="Timetable swaps" value={swaps} loading={!items} sub="In the next 30 days" icon={Repeat} color="var(--cat-swap)" />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="reveal lg:col-span-3" title="Calendar activity" sub="Campus items per month">
          {!items ? <div className="skel" style={{ height: 180 }} /> : (
            <div className="bars">
              {months.map((m, i) => (
                <div key={m.key} className="bars-col">
                  <b>{m.n}</b>
                  <i className={m.n ? "" : "zero"} style={{ "--i": i, height: `${Math.max(6, (100 * m.n) / maxM)}%`, ...(m.now ? { background: "linear-gradient(180deg,#ffc84f,#f2a71b)" } : {}) }} title={`${m.label}: ${m.n}`} />
                  <span style={m.now ? { color: "var(--gold-600)" } : undefined}>{m.label}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card className="reveal lg:col-span-2" title="By category" sub="All items on the campus calendar">
          {!items ? <div className="skel" style={{ height: 180 }} /> : byCat.length === 0 ? (
            <p className="muted text-sm">No items yet.</p>
          ) : (
            <div className="flex flex-wrap items-center gap-6">
              <Donut data={byCat} total={all.length} />
              <div className="donut-legend min-w-[160px] flex-1">
                {byCat.map((d) => <div key={d.key}><i style={{ "--c": d.color }} />{d.label}<b>{d.n}</b></div>)}
              </div>
            </div>
          )}
        </Card>
      </div>

      <section className="reveal">
        <SectionTitle title="Quick actions" />
        <div className="grid gap-4 md:grid-cols-3">
          {QUICK.map(({ to, icon: Icon, title, text }) => (
            <Link key={to} to={to} className="action">
              <span className="icon-tile"><Icon /></span>
              <span><b>{title}</b><small>{text}</small></span>
              <span className="arrow"><ArrowRight /></span>
            </Link>
          ))}
        </div>
      </section>

      <Card className="reveal" bodyClass="" title="Coming up on the campus calendar" sub="What students see on their Campus tab"
        action={<ButtonLink to="/campus" variant="secondary" size="sm" icon={Landmark}>Manage</ButtonLink>}>
        {!items && <SkeletonRows rows={3} />}
        {items && upcoming.length === 0 && (
          <EmptyState icon={Landmark} title="No upcoming dates" action={<ButtonLink to="/campus" icon={Upload}>Import the calendar</ButtonLink>}>
            Import the academic calendar from Excel, or add dates one by one.
          </EmptyState>
        )}
        {upcoming.slice(0, 6).map((i) => {
          const c = campusCat(i.category);
          return (
            <div key={i.id} className={`row ${c.cat}`}>
              <DateBlock date={i.date} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="row-title">{i.title}</p>
                  <span className={`chip ${c.cat}`}><span className="dot" />{c.label}</span>
                </div>
                <div className="row-meta">
                  <span><CalendarDays /> {longDate(i.date)}{i.endDate && i.endDate !== i.date ? ` to ${longDate(i.endDate)}` : ""}</span>
                  <span><Users /> {i.category === "SWAP" ? `Follows the ${i.followsDay} timetable` : i.appliesTo || "All students"}</span>
                </div>
              </div>
              <span className="chip chip-plain self-center">{i.date <= today ? "Ongoing" : relDay(i.date)}</span>
            </div>
          );
        })}
      </Card>
    </div>
  );
}
