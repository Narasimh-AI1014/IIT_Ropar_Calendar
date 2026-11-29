import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { BookOpen, Clock, Globe, ListChecks, MapPin, RotateCcw, Save, Search, Send, Users, X } from "lucide-react";
import { facultyApi } from "../api/facultyApi";
import { Alert, Button, ButtonLink, Field, PageHero, SuccessCard, longDate, useToast } from "../components/ui";
import { POST_TYPES, normalizeCategory } from "../lib/categories";

const EMPTY = {
  title: "", category: "QUIZ", date: "", start: "", end: "", venue: "", description: "",
  audience: "COURSES", courses: [], notify: true,
};

function validate(f) {
  const errs = [];
  if (!f.title.trim()) errs.push("Please enter a title.");
  if (!f.date) errs.push("Please choose a date.");
  if (f.start && f.end && f.end <= f.start) errs.push("The end time must be after the start time.");
  if (f.end && !f.start) errs.push("Add a start time, or clear the end time.");
  if (f.audience === "COURSES" && f.courses.length === 0) errs.push("Choose at least one course, or choose Everyone.");
  return errs;
}

function Step({ n, title, sub, children, i }) {
  return (
    <section className="card rise" style={{ "--i": i }}>
      <div className="card-head">
        <div className="flex items-center gap-3">
          <span className="step-num">{n}</span>
          <div>
            <h2>{title}</h2>
            {sub && <p>{sub}</p>}
          </div>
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
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const editId = params.get("edit");
  const qType = POST_TYPES[params.get("type")] ? params.get("type") : "QUIZ";
  const qCourse = params.get("course");

  const [courses, setCourses] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [f, setF] = useState({ ...EMPTY, category: qType, audience: qType === "EVENT" && !qCourse ? "ALL" : "COURSES", courses: qCourse ? [qCourse] : [] });
  const [loadingEdit, setLoadingEdit] = useState(!!editId);
  const [search, setSearch] = useState("");
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null);
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    facultyApi.getMyCourses().then(setCourses).catch((e) => setLoadError(e.response?.data?.message || e.message));
  }, []);

  // Editing: load the existing post into the form.
  useEffect(() => {
    if (!editId) return;
    facultyApi.getMyEvents()
      .then((list) => {
        const ev = (list || []).find((e) => String(e.id) === String(editId));
        if (!ev) { setServerError("That post could not be found. It may have been cancelled."); return; }
        setF({
          title: ev.title || "", category: normalizeCategory(ev.category) in POST_TYPES ? normalizeCategory(ev.category) : "EVENT",
          date: ev.date || "", start: ev.start || "", end: ev.end || "", venue: ev.venue || "", description: ev.description || "",
          audience: ev.everyone ? "ALL" : "COURSES", courses: ev.courses || [], notify: ev.notify !== false,
        });
      })
      .catch((e) => setServerError(e.response?.data?.message || e.message))
      .finally(() => setLoadingEdit(false));
  }, [editId]);

  const set = (key) => (e) => setF({ ...f, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const setCategory = (category) => setF({ ...f, category, audience: category === "EVENT" && f.courses.length === 0 ? "ALL" : "COURSES" });
  const toggleCourse = (code) => setF({ ...f, courses: f.courses.includes(code) ? f.courses.filter((c) => c !== code) : [...f.courses, code] });

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!courses) return [];
    const pool = courses.filter((c) => !f.courses.includes(c.code));
    if (!q) return pool.slice(0, 6);
    return pool.filter((c) => c.code.toLowerCase().includes(q) || String(c.title).toLowerCase().includes(q)).slice(0, 12);
  }, [courses, search, f.courses]);

  const reach = courses ? courses.filter((c) => f.courses.includes(c.code)).reduce((a, c) => a + (c.students || 0), 0) : 0;
  const t = POST_TYPES[f.category];

  const submit = async (e) => {
    e.preventDefault();
    setServerError("");
    const errs = validate(f);
    setErrors(errs);
    if (errs.length) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }

    const payload = {
      title: f.title.trim(), category: f.category, date: f.date, start: f.start || null, end: f.end || null,
      venue: f.venue.trim(), description: f.description.trim(), notify: f.notify,
      audience: { type: f.audience, courses: f.audience === "COURSES" ? f.courses : [] },
    };

    setSaving(true);
    try {
      const res = editId ? await facultyApi.updateEvent(editId, payload) : await facultyApi.createEvent(payload);
      if (editId) { toast(`“${payload.title}” was updated.`); navigate("/events"); return; }
      setDone({ title: payload.title, reached: res?.reached });
    } catch (err) {
      setServerError(err.response?.data?.message || err.message || "Could not save the post. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const again = () => { setF(EMPTY); setSearch(""); setErrors([]); setDone(null); setServerError(""); };

  const hero = (
    <PageHero
      crumbs={[{ label: "Home", to: "/" }, { label: "My posts", to: "/events" }, { label: editId ? "Edit post" : "Create post" }]}
      eyebrow={editId ? "Editing" : "New post"}
      title={editId ? "Edit your post" : "Create a post"}
      lead="A quiz reaches only students who picked that subject. An announcement or conference can go to everyone."
    />
  );

  if (done) {
    return (
      <div className="space-y-7">
        {hero}
        <div className="mx-auto max-w-2xl">
          <SuccessCard
            title="Posted successfully"
            action={<><Button icon={RotateCcw} iconClass="i-spin" onClick={again}>Post something else</Button><ButtonLink to="/events" variant="secondary" icon={ListChecks}>View my posts</ButtonLink></>}
          >
            “{done.title}” was saved. {typeof done.reached === "number" ? `It reaches ${done.reached} students.` : "Students will see it soon."}
          </SuccessCard>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {hero}
      {loadingEdit ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]"><div className="skel" style={{ height: 420, borderRadius: 20 }} /><div className="skel" style={{ height: 320, borderRadius: 20 }} /></div>
      ) : (
        <form onSubmit={submit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            {(errors.length > 0 || serverError || loadError) && (
              <Alert>
                {errors.map((m) => <p key={m}>{m}</p>)}
                {serverError && <p>{serverError}</p>}
                {loadError && <p>Could not load the course list: {loadError}</p>}
              </Alert>
            )}

            <Step i={0} n="1" title="What are you posting?" sub="Pick a type. It decides the default audience.">
              <div className="grid gap-3 sm:grid-cols-3">
                {Object.entries(POST_TYPES).map(([v, p]) => (
                  <Choice key={v} on={f.category === v} onClick={() => setCategory(v)} icon={p.icon} title={p.label} text={p.hint} />
                ))}
              </div>
              <Field label="Title">
                <input className="inp" value={f.title} onChange={set("title")} placeholder="e.g. DSSR Quiz 1, or Conference on AI" />
              </Field>
            </Step>

            <Step i={1} n="2" title="When and where" sub="Leave the times empty for an all-day post.">
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Date"><input type="date" className="inp" value={f.date} onChange={set("date")} /></Field>
                <Field label="From" optional><input type="time" className="inp" value={f.start} onChange={set("start")} /></Field>
                <Field label="To" optional><input type="time" className="inp" value={f.end} onChange={set("end")} /></Field>
              </div>
              <Field label="Room number or place" optional>
                <div className="inp-wrap"><MapPin /><input className="inp" value={f.venue} onChange={set("venue")} placeholder="e.g. L-102 or Auditorium" /></div>
              </Field>
              <Field label="Details" optional hint="Syllabus, speakers, instructions or a link.">
                <textarea className="inp" value={f.description} onChange={set("description")} rows={4} />
              </Field>
            </Step>

            <Step i={2} n="3" title="Who is this for?" sub="Only the chosen students get it on their calendars.">
              <div className="grid gap-3 sm:grid-cols-2">
                <Choice on={f.audience === "COURSES"} onClick={() => setF({ ...f, audience: "COURSES" })} icon={BookOpen} title="Students of certain courses" text="Only students who picked those subjects" />
                <Choice on={f.audience === "ALL"} onClick={() => setF({ ...f, audience: "ALL" })} icon={Globe} title="Everyone" text="Every student on the site" />
              </div>

              {f.audience === "COURSES" && (
                <div className="space-y-3">
                  {f.courses.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {f.courses.map((code) => (
                        <span key={code} className="tag">{code}<button type="button" onClick={() => toggleCourse(code)} aria-label={`Remove ${code}`}><X size={13} /></button></span>
                      ))}
                    </div>
                  )}
                  {!courses && !loadError && <div className="skel" style={{ height: 46 }} />}
                  {courses && courses.length === 0 && <Alert tone="warn">No courses found for your account. Please contact the academic section.</Alert>}
                  {courses && courses.length > 0 && (
                    <>
                      <div className="inp-wrap"><Search /><input className="inp" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search a course by code or name, like CS506" aria-label="Search courses" /></div>
                      {search.trim() && matches.length === 0 && <p className="field-hint">No course found.</p>}
                      <div className="grid gap-2 sm:grid-cols-2">
                        {matches.map((c) => (
                          <button key={c.code} type="button" onClick={() => { toggleCourse(c.code); setSearch(""); }} className="choice" style={{ padding: 12, alignItems: "center" }}>
                            <span className="code">{c.code}</span>
                            <span className="min-w-0 flex-1 truncate text-sm">{c.title}</span>
                            <span className="shrink-0 text-xs muted">{c.students} students</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              <button type="button" className={`switch-row ${f.notify ? "on" : ""}`} onClick={() => setF({ ...f, notify: !f.notify })} aria-pressed={f.notify}>
                <span className={`switch ${f.notify ? "on" : ""}`} aria-hidden="true" />
                <span><b>Add to students' Google Calendar automatically</b><small>Students can still remove it from their own list.</small></span>
              </button>
            </Step>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-[90px]">
            <section className="card rise" style={{ "--i": 1 }}>
              <div className="card-head"><h3>Live preview</h3><span className="chip chip-plain">{editId ? "Editing" : "Draft"}</span></div>
              <div className="card-body space-y-4">
                <div className="pv" style={{ "--c": t.color }}>
                  <div className="pv-bar" />
                  <div className="pv-body">
                    <span className={`chip ${t.cat}`}><span className="dot" />{t.label}</span>
                    <p className="pv-title">{f.title.trim() || "Untitled post"}</p>
                    <div className="row-meta" style={{ flexDirection: "column", gap: 6 }}>
                      <span><Clock /> {f.date ? longDate(f.date) : "Pick a date"}{f.start ? ` · ${f.start}${f.end ? ` – ${f.end}` : ""}` : f.date ? " · All day" : ""}</span>
                      {f.venue.trim() && <span><MapPin /> {f.venue}</span>}
                      <span><Users /> {f.audience === "ALL" ? "Everyone" : f.courses.length ? f.courses.join(", ") : "No course chosen"}</span>
                    </div>
                  </div>
                </div>
                <div className="reach">
                  <Users size={28} color="#f2a71b" />
                  <div>
                    <b>{f.audience === "ALL" ? "All" : reach.toLocaleString("en-IN")}</b>
                    <small>{f.audience === "ALL" ? "students on the site" : "students will receive this"}</small>
                  </div>
                </div>
                <Button type="submit" size="lg" block loading={saving} icon={editId ? Save : Send} iconClass="i-move">{editId ? "Save changes" : "Publish post"}</Button>
                {editId && <ButtonLink to="/events" variant="secondary" className="w-full">Discard changes</ButtonLink>}
                <p className="field-hint text-center" style={{ marginTop: 0 }}>You can edit or cancel it later from My posts.</p>
              </div>
            </section>
          </aside>
        </form>
      )}
    </div>
  );
}
