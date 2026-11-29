import { useEffect, useMemo, useState } from "react";
import { CalendarPlus, CalendarX, Clock, MapPin, Pencil, Search, Users } from "lucide-react";
import { facultyApi } from "../api/facultyApi";
import { Alert, Button, ButtonLink, DateBlock, EmptyState, PageHero, SkeletonRows, monthLabel, relDay, todayISO, useConfirm, useToast } from "../components/ui";
import { POST_TYPES, normalizeCategory, sortKey, timeRange, typeOf } from "../lib/categories";

export default function MyEvents() {
  const confirm = useConfirm();
  const toast = useToast();
  const [events, setEvents] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [tab, setTab] = useState("upcoming");
  const [kind, setKind] = useState("ALL");
  const [query, setQuery] = useState("");

  const load = () => facultyApi.getMyEvents().then(setEvents).catch((e) => setError(e.response?.data?.message || e.message));
  useEffect(() => { load(); }, []);

  const cancel = async (ev) => {
    const ok = await confirm({
      title: `Cancel “${ev.title}”?`,
      message: "It will be removed from every student's calendar. This cannot be undone.",
      icon: CalendarX,
      confirmLabel: "Cancel post",
      cancelLabel: "Keep post",
    });
    if (!ok) return;
    setBusyId(ev.id);
    setError("");
    try {
      await facultyApi.cancelEvent(ev.id);
      await load();
      toast(`“${ev.title}” was cancelled.`);
    } catch (e) {
      setError("Could not cancel: " + (e.response?.data?.message || e.message));
    } finally {
      setBusyId(null);
    }
  };

  const today = todayISO();
  const all = events || [];
  const counts = { upcoming: all.filter((e) => e.date >= today).length, past: all.filter((e) => e.date < today).length, all: all.length };

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all
      .filter((e) => (tab === "upcoming" ? e.date >= today : tab === "past" ? e.date < today : true))
      .filter((e) => kind === "ALL" || normalizeCategory(e.category) === kind)
      .filter((e) => !q || e.title.toLowerCase().includes(q) || (e.courses || []).join(" ").toLowerCase().includes(q))
      .sort((a, b) => (tab === "past" ? sortKey(b).localeCompare(sortKey(a)) : sortKey(a).localeCompare(sortKey(b))));
  }, [all, tab, kind, query, today]);

  let lastMonth = null;

  return (
    <div className="space-y-6">
      <PageHero
        crumbs={[{ label: "Home", to: "/" }, { label: "My posts" }]}
        eyebrow="Manage"
        title="My posts"
        lead="Quizzes, class changes and announcements you have posted. Edit them any time, or cancel to remove them from students' calendars."
        actions={<ButtonLink to="/events/new" variant="gold" icon={CalendarPlus}>Create post</ButtonLink>}
      />

      {error && <Alert>{error}</Alert>}

      <div className="flex flex-wrap items-center gap-3">
        <div className="tabs" role="tablist" aria-label="Filter by date">
          {[["upcoming", "Upcoming"], ["past", "Past"], ["all", "All"]].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}<span>{counts[k]}</span></button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={`filter-chip ${kind === "ALL" ? "" : "off"}`} onClick={() => setKind("ALL")}><span className="dot" />All types</button>
          {Object.entries(POST_TYPES).map(([k, t]) => (
            <button key={k} className={`filter-chip ${kind === k ? "" : "off"}`} style={{ "--c": t.color }} onClick={() => setKind(kind === k ? "ALL" : k)} aria-pressed={kind === k}>
              <span className="dot" />{t.short}
            </button>
          ))}
        </div>
        <div className="inp-wrap ml-auto w-full lg:w-72">
          <Search />
          <input className="inp" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title or course" aria-label="Search posts" />
        </div>
      </div>

      <section className="card overflow-hidden">
        {!events && !error && <SkeletonRows rows={4} />}
        {events && shown.length === 0 && (
          <EmptyState
            icon={CalendarPlus}
            title={all.length === 0 ? "You have not posted anything yet" : "No posts match"}
            action={all.length === 0 && <ButtonLink to="/events/new" icon={CalendarPlus}>Create your first post</ButtonLink>}
          >
            {all.length === 0 ? "Schedule a quiz, change a class or share an announcement." : "Try another filter or search term."}
          </EmptyState>
        )}

        {shown.map((ev, idx) => {
          const t = typeOf(ev.category);
          const month = monthLabel(ev.date);
          const showMonth = month !== lastMonth;
          lastMonth = month;
          const past = ev.date < today;
          return (
            <div key={ev.id}>
              {showMonth && <div className="month-head">{month}</div>}
              <div className={`row ${t.cat} rise`} style={{ "--i": Math.min(idx, 8) }}>
                <DateBlock date={ev.date} past={past} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="row-title">{ev.title}</p>
                    <span className={`chip ${t.cat}`}><span className="dot" />{t.short}</span>
                    <span className="chip chip-plain">{relDay(ev.date)}</span>
                  </div>
                  <div className="row-meta">
                    <span><Clock /> {timeRange(ev)}</span>
                    {ev.venue && <span><MapPin /> {ev.venue}</span>}
                    <span><Users /> {ev.everyone ? "Everyone" : (ev.courses || []).join(", ")}</span>
                  </div>
                  {ev.description && <p className="row-desc">{ev.description}</p>}
                </div>
                <div className="row-actions">
                  {!past && <ButtonLink to={`/events/new?edit=${ev.id}`} variant="secondary" size="sm" icon={Pencil}>Edit</ButtonLink>}
                  <Button variant="danger" size="sm" icon={CalendarX} loading={busyId === ev.id} onClick={() => cancel(ev)}>Cancel</Button>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
