import { useState } from "react";
import { BookOpen, CalendarCheck, ClipboardList, Clock, Globe, MapPin, PartyPopper, RotateCcw, Send, Users } from "lucide-react";
import { adminApi } from "../api/adminApi";
import { Alert, Button, Field, PageHero, SuccessCard, longDate } from "../components/ui";

const CATEGORIES = [
  ["EVENT", "Event", "Fests, talks, programmes", PartyPopper, "var(--cat-event)", "cat-EVENT"],
  ["QUIZ", "Quiz", "Short tests for a course", CalendarCheck, "var(--cat-quiz)", "cat-QUIZ"],
  ["EXAM", "Exam", "Mid-sem, end-sem, re-exams", ClipboardList, "var(--cat-exam)", "cat-EXAM"],
];
const CAT = Object.fromEntries(CATEGORIES.map(([v, l, , , color, cls]) => [v, { label: l, color, cls }]));

const AUDIENCES = [
  ["ALL", "Everyone", "All students", Globe],
  ["COURSES", "Specific courses", "Only students enrolled in these courses", BookOpen],
  ["GROUP", "Specific group", "By department and/or year of entry", Users],
];

const EMPTY = {
  title: "", category: "EVENT", date: "", start: "", end: "", venue: "", description: "",
  audience: "ALL", courses: "", departments: "", years: "", notify: true,
};

const toList = (s) => s.split(/[,\s]+/).map((x) => x.trim()).filter(Boolean);

function validate(f) {
  const errs = [];
  if (!f.title.trim()) errs.push("Please enter a title.");
  if (!f.date) errs.push("Please choose a date.");
  if (f.start && f.end && f.end <= f.start) errs.push("The end time must be after the start time.");
  if (f.end && !f.start) errs.push("Add a start time, or clear the end time.");
  if (f.audience === "COURSES" && toList(f.courses).length === 0) errs.push("Enter at least one course code.");
  if (f.audience === "GROUP") {
    if (toList(f.departments).length === 0 && toList(f.years).length === 0) errs.push("Enter a department, a year of entry, or both.");
    if (toList(f.years).some((y) => !/^\d{4}$/.test(y))) errs.push("Years must have 4 digits, for example 2025.");
  }
  return errs;
}

function Step({ n, title, sub, children, i }) {
  return (
    <section className="card rise" style={{ "--i": i }}>
      <div className="card-head">
        <div className="flex items-center gap-3">
          <span className="step-num">{n}</span>
          <div><h2>{title}</h2>{sub && <p>{sub}</p>}</div>
        </div>
      </div>
      <div className="card-body space-y-5">{children}</div>
    </section>
  );
}

function Choice({ on, onClick, icon: Icon, title, text }) {
  return (
    <button type="button" onClick={onClick} className={`choice ${on ? "on" : ""}`} aria-pressed={on}>
      <span className="icon-tile"><Icon /></span>
      <span className="pr-6"><b>{title}</b><small>{text}</small></span>
      <span className="choice-check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg></span>
    </button>
  );
}

export default function CreateEvent() {
  const [f, setF] = useState(EMPTY);
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null);
  const [serverError, setServerError] = useState("");

  const set = (key) => (e) => setF({ ...f, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setServerError("");
    const errs = validate(f);
    setErrors(errs);
    if (errs.length) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }

    const payload = {
      title: f.title.trim(), category: f.category, date: f.date, start: f.start || null, end: f.end || null,
      venue: f.venue.trim(), description: f.description.trim(), notify: f.notify,
      audience: {
        type: f.audience,
        courses: f.audience === "COURSES" ? toList(f.courses).map((c) => c.toUpperCase()) : [],
        departments: f.audience === "GROUP" ? toList(f.departments).map((d) => d.toUpperCase()) : [],
        entryYears: f.audience === "GROUP" ? toList(f.years).map(Number) : [],
      },
    };

    setSaving(true);
    try {
      const res = await adminApi.createEvent(payload);
      setDone({ title: payload.title, reached: res.reached });
    } catch (err) {
      setServerError(err.response?.data?.message || err.message || "Could not save the event. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const again = () => { setF(EMPTY); setErrors([]); setDone(null); setServerError(""); };

  const audienceText =
    f.audience === "ALL" ? "Everyone"
    : f.audience === "COURSES" ? (toList(f.courses).map((c) => c.toUpperCase()).join(", ") || "No course entered")
    : [toList(f.departments).map((d) => d.toUpperCase()).join(", "), toList(f.years).join(", ")].filter(Boolean).join(" · ") || "No group entered";

  const hero = (
    <PageHero
      crumbs={[{ label: "Home", to: "/" }, { label: "Create event" }]}
      eyebrow="New event"
      title="Create an event"
      lead="Post a fest, quiz or exam. Choose who it is for, and the system adds it to those students' calendars."
    />
  );

  if (done) {
    return (
      <div className="space-y-7">
        {hero}
        <div className="mx-auto max-w-2xl">
          <SuccessCard title="Event posted" action={<Button icon={RotateCcw} iconClass="i-spin" onClick={again}>Create another event</Button>}>
            “{done.title}” was saved.{" "}
            {typeof done.reached === "number" ? `It reaches ${done.reached} students.` : "The students it applies to will get it on their calendar."}
          </SuccessCard>
        </div>
      </div>
    );
  }

  const c = CAT[f.category];

  return (
    <div className="space-y-7">
      {hero}
      <form onSubmit={submit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          {(errors.length > 0 || serverError) && (
            <Alert>
              {errors.map((m) => <p key={m}>{m}</p>)}
              {serverError && <p>{serverError}</p>}
            </Alert>
          )}

          <Step i={0} n="1" title="Event details" sub="What is happening?">
            <div className="grid gap-3 sm:grid-cols-3">
              {CATEGORIES.map(([v, l, hint, Icon]) => <Choice key={v} on={f.category === v} onClick={() => setF({ ...f, category: v })} icon={Icon} title={l} text={hint} />)}
            </div>
            <Field label="Title"><input value={f.title} onChange={set("title")} placeholder="e.g. Cultural Fest or CS Quiz 1" className="inp" /></Field>
            <Field label="Details" optional hint="Programme, performers, instructions."><textarea value={f.description} onChange={set("description")} rows={4} className="inp" /></Field>
          </Step>

          <Step i={1} n="2" title="When and where" sub="Leave the times empty for an all-day event.">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Date"><input type="date" value={f.date} onChange={set("date")} className="inp" /></Field>
              <Field label="Start time" optional><input type="time" value={f.start} onChange={set("start")} className="inp" /></Field>
              <Field label="End time" optional><input type="time" value={f.end} onChange={set("end")} className="inp" /></Field>
            </div>
            <Field label="Venue" optional><div className="inp-wrap"><MapPin /><input value={f.venue} onChange={set("venue")} placeholder="e.g. Main Ground" className="inp" /></div></Field>
          </Step>

          <Step i={2} n="3" title="Who is this for?" sub="The event is added only to these students' calendars.">
            <div className="grid gap-3 sm:grid-cols-3">
              {AUDIENCES.map(([v, label, text, Icon]) => <Choice key={v} on={f.audience === v} onClick={() => setF({ ...f, audience: v })} icon={Icon} title={label} text={text} />)}
            </div>
            {f.audience === "COURSES" && (
              <Field label="Course codes" hint="Separate with commas, for example CS301, MA201.">
                <input value={f.courses} onChange={set("courses")} placeholder="CS301, MA201" className="inp" />
              </Field>
            )}
            {f.audience === "GROUP" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Department codes" hint="For example CSE, ELE. Leave empty for all."><input value={f.departments} onChange={set("departments")} placeholder="CSE, ELE" className="inp" /></Field>
                <Field label="Year of entry" hint="For example 2025. Leave empty for all."><input value={f.years} onChange={set("years")} placeholder="2025" className="inp" /></Field>
              </div>
            )}
            <button type="button" className={`switch-row ${f.notify ? "on" : ""}`} onClick={() => setF({ ...f, notify: !f.notify })} aria-pressed={f.notify}>
              <span className={`switch ${f.notify ? "on" : ""}`} aria-hidden="true" />
              <span><b>Notify students that this was added</b><small>Students are told that a new event was added to their calendar.</small></span>
            </button>
          </Step>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-[90px]">
          <section className="card rise" style={{ "--i": 1 }}>
            <div className="card-head"><h3>Live preview</h3><span className="chip chip-plain">Draft</span></div>
            <div className="card-body space-y-4">
              <div className="pv" style={{ "--c": c.color }}>
                <div className="pv-bar" />
                <div className="pv-body">
                  <span className={`chip ${c.cls}`}><span className="dot" />{c.label}</span>
                  <p className="pv-title">{f.title.trim() || "Untitled event"}</p>
                  <div className="row-meta" style={{ flexDirection: "column", gap: 6 }}>
                    <span><Clock /> {f.date ? longDate(f.date) : "Pick a date"}{f.start ? ` · ${f.start}${f.end ? ` – ${f.end}` : ""}` : f.date ? " · All day" : ""}</span>
                    {f.venue.trim() && <span><MapPin /> {f.venue}</span>}
                    <span><Users /> {audienceText}</span>
                  </div>
                </div>
              </div>
              <Button type="submit" size="lg" block loading={saving} icon={Send} iconClass="i-move">Post event</Button>
              <p className="field-hint text-center" style={{ marginTop: 0 }}>Students get it at their next calendar sync.</p>
            </div>
          </section>
        </aside>
      </form>
    </div>
  );
}
