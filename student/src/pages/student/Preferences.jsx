import { useEffect, useMemo, useState } from "react";
import { BookOpen, CalendarCheck, Check, ClipboardList, BellRing, PartyPopper, Save, Search, Sparkles, UserRound } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { http } from "../../api/http";
import { useAuth } from "../../context/AuthContext";
import { Alert, Button, EmptyState, PageHero, SkeletonPage } from "../../components/ui";
import { catOf } from "../../lib/colors";

const SWITCHES = [
  { key: "quiz", title: "Quizzes", text: "Quizzes posted for your subjects", icon: CalendarCheck, color: "var(--cat-quiz)" },
  { key: "exam", title: "Exams", text: "Exam dates for your subjects", icon: ClipboardList, color: "var(--cat-exam)" },
  { key: "change", title: "Class changes", text: "Rescheduled or cancelled lectures", icon: BellRing, color: "var(--cat-change)" },
  { key: "event", title: "Events", text: "Fests, talks and other campus events", icon: PartyPopper, color: "var(--cat-event)" },
];

const niceDate = (d) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });

function Tick({ on }) {
  return (
    <span className={`tick ${on ? "on" : ""}`} aria-hidden="true">
      <Check strokeWidth={3} />
    </span>
  );
}

function CourseCard({ c, onToggle }) {
  return (
    <button type="button" onClick={() => onToggle(c)} className={`choice ${c.picked ? "on" : ""}`} style={{ alignItems: "center" }} aria-pressed={c.picked}>
      <Tick on={c.picked} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{c.name}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs muted">
          <span className="code" style={{ fontSize: 11, padding: "0 6px" }}>{c.code}</span>
          {c.level && <span>{c.level}</span>}
          {c.enrolled && <span className="chip chip-ok" style={{ padding: "0 7px", fontSize: 11 }}>Enrolled</span>}
          {!c.hasSlots && <span className="chip chip-plain" style={{ padding: "0 7px", fontSize: 11 }}>no timetable yet</span>}
        </p>
      </div>
    </button>
  );
}

export default function Preferences() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const selKey = ["selections", user?.email];
  const prefKey = ["preferences", user?.email];
  const profKey = ["profile", user?.email];
  const catKey = ["catalog", user?.email];

  const sel = useQuery({ queryKey: selKey, queryFn: () => http.get("/student/me/selections") });
  const prefs = useQuery({ queryKey: prefKey, queryFn: () => http.get("/student/me/preferences") });
  const prof = useQuery({ queryKey: profKey, queryFn: () => http.get("/student/me/profile") });
  const cat = useQuery({ queryKey: catKey, queryFn: () => http.get("/student/me/catalog") });

  // ---- the "About you" form ----
  const [form, setForm] = useState({ program: "", dept: "", year: "", subgroup: "" });
  const [filled, setFilled] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!prof.data || filled) return;
    const p = prof.data.profile || prof.data.guess || {};
    setForm({
      program: p.program && p.program !== "UNKNOWN" ? p.program : "",
      dept: p.dept || "",
      year: p.year ? String(p.year) : "",
      subgroup: p.subgroup || "",
    });
    setFilled(true);
  }, [prof.data, filled]);

  const saveProfile = useMutation({
    mutationFn: (body) => http.put("/student/me/profile", body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: profKey });
      qc.invalidateQueries({ queryKey: catKey });
    },
  });

  const savePick = useMutation({
    mutationFn: (p) => http.put("/student/me/selections", { picks: [p] }),
    onMutate: async (p) => {
      await qc.cancelQueries({ queryKey: selKey });
      await qc.cancelQueries({ queryKey: catKey });
      const prevSel = qc.getQueryData(selKey);
      const prevCat = qc.getQueryData(catKey);
      if (prevSel) {
        qc.setQueryData(selKey, {
          ...prevSel,
          items: prevSel.items.map((i) => (i.type === p.type && i.ref === p.ref ? { ...i, picked: p.picked } : i)),
        });
      }
      if (prevCat && p.type === "COURSE") {
        qc.setQueryData(catKey, {
          ...prevCat,
          courses: prevCat.courses.map((c) => (c.code === p.ref ? { ...c, picked: p.picked } : c)),
        });
      }
      return { prevSel, prevCat };
    },
    onError: (_e, _p, ctx) => {
      if (ctx?.prevSel) qc.setQueryData(selKey, ctx.prevSel);
      if (ctx?.prevCat) qc.setQueryData(catKey, ctx.prevCat);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: selKey });
      qc.invalidateQueries({ queryKey: catKey });
    },
  });

  const savePref = useMutation({
    mutationFn: (body) => http.put("/student/me/preferences", body),
    onMutate: async (body) => {
      await qc.cancelQueries({ queryKey: prefKey });
      const prev = qc.getQueryData(prefKey);
      qc.setQueryData(prefKey, { ...prev, ...body });
      return { prev };
    },
    onError: (_e, _b, ctx) => ctx?.prev && qc.setQueryData(prefKey, ctx.prev),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: prefKey });
      qc.invalidateQueries({ queryKey: selKey });
    },
  });

  const toggleCourse = (c) => savePick.mutate({ type: "COURSE", ref: c.code, picked: !c.picked });

  const courses = cat.data?.courses || [];
  const chosenCourses = courses.filter((c) => c.picked);
  const suggested = courses.filter((c) => c.suggested && !c.picked);
  const found = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return courses
      .filter((c) => !c.picked && (c.code.toLowerCase().includes(q) || String(c.name).toLowerCase().includes(q) || c.dept.toLowerCase() === q))
      .slice(0, 30);
  }, [courses, search]);

  if (sel.isLoading || prefs.isLoading || prof.isLoading || cat.isLoading) return <SkeletonPage />;
  if (sel.isError || prefs.isError || prof.isError || cat.isError)
    return <Alert>Could not load your page. Refresh or log in again.</Alert>;

  const programs = prof.data.programs || [];
  const departments = prof.data.departments || [];
  const chosenProgram = programs.find((p) => p.code === form.program);
  const maxYear = chosenProgram ? chosenProgram.years : 4;
  const hasProfile = !!prof.data.profile;
  const items = sel.data.items;
  const ticked = items.filter((i) => i.picked).length;
  const formOk = form.program && form.dept.trim().length >= 2 && form.year;


  return (
    <div className="space-y-7">
      <PageHero
        eyebrow="Personalise"
        title="Courses & preferences"
        lead="Tell us who you are, pick your subjects, and choose what goes into your Google Calendar. Everything saves as you go."
        aside={
          <div className="flex gap-3">
            <div className="hero-stat"><b>{chosenCourses.length}</b><span>subjects picked</span></div>
            <div className="hero-stat"><b>{ticked}</b><span>items ticked</span></div>
          </div>
        }
      />

      <section className={`card rise ${hasProfile ? "" : "ring-2"}`} style={hasProfile ? undefined : { "--tw-ring-color": "var(--acc-300)" }}>
        <div className="card-head">
          <div className="flex items-center gap-3">
            <span className="icon-tile solid"><UserRound /></span>
            <div>
              <h2>About you</h2>
              <p>{hasProfile ? "We use this to suggest subjects. You can still pick any subject below." : "Tell us once. We have filled in a guess from your email, so please check it."}</p>
            </div>
          </div>
          {!hasProfile && <span className="chip chip-gold">Action needed</span>}
        </div>
        <div className="card-body">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="field">
              <span className="field-label">Program</span>
              <select className="inp" value={form.program} onChange={(e) => setForm({ ...form, program: e.target.value, year: "" })}>
                <option value="">Choose…</option>
                {programs.map((p) => <option key={p.code} value={p.code}>{p.label}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Department <em>like CS, EE, ME</em></span>
              <input className="inp uppercase" list="dept-list" maxLength={4} value={form.dept} onChange={(e) => setForm({ ...form, dept: e.target.value.toUpperCase() })} placeholder="CS" />
              <datalist id="dept-list">{departments.map((d) => <option key={d} value={d} />)}</datalist>
            </label>
            <label className="field">
              <span className="field-label">Year</span>
              <select className="inp" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}>
                <option value="">Choose…</option>
                {Array.from({ length: maxYear }, (_, i) => i + 1).map((y) => <option key={y} value={y}>Year {y}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Sub-branch <em>optional</em></span>
              <input className="inp" maxLength={80} value={form.subgroup} onChange={(e) => setForm({ ...form, subgroup: e.target.value })} placeholder="e.g. Data Science" />
            </label>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button icon={Save} disabled={!formOk} loading={saveProfile.isPending} onClick={() => saveProfile.mutate({ ...form, year: Number(form.year) })}>
              {saveProfile.isPending ? "Saving…" : hasProfile ? "Update" : "Save and show my subjects"}
            </Button>
            {saveProfile.isSuccess && <span className="chip chip-ok"><Check size={13} /> Saved</span>}
            {saveProfile.isError && <span className="text-sm" style={{ color: "var(--bad)" }}>{saveProfile.error?.response?.data?.message || "Could not save. Check the details."}</span>}
          </div>
        </div>
      </section>

      <section className="card reveal">
        <div className="card-head">
          <div className="flex items-center gap-3">
            <span className="icon-tile"><BookOpen /></span>
            <div><h2>Your subjects</h2><p>Tap a subject to add or remove it. Only these go into your calendar.</p></div>
          </div>
          <span className="chip chip-acc">{chosenCourses.length} selected</span>
        </div>
        <div className="card-body space-y-6">
          {chosenCourses.length === 0 ? (
            <EmptyState icon={BookOpen} title="No subjects yet">Pick from the suggestions or search below.</EmptyState>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {chosenCourses.map((c) => <CourseCard key={c.code} c={c} onToggle={toggleCourse} />)}
            </div>
          )}

          {hasProfile && (
            <div>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold" style={{ color: "var(--ink-2)" }}><Sparkles size={16} color="var(--gold-600)" /> Suggested for you</h3>
              {suggested.length === 0 ? (
                <p className="text-sm muted">No more suggestions. Use the search below to find other subjects.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {suggested.map((c) => <CourseCard key={c.code} c={c} onToggle={toggleCourse} />)}
                </div>
              )}
            </div>
          )}

          <div>
            <h3 className="mb-3 text-sm font-bold" style={{ color: "var(--ink-2)" }}>Find any other subject</h3>
            <div className="inp-wrap mb-3">
              <Search />
              <input className="inp" placeholder="Search by name, code, or department (like EE)" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search subjects" />
            </div>
            {search.trim() && found.length === 0 && <p className="text-sm muted">No subject found.</p>}
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {found.map((c) => <CourseCard key={c.code} c={c} onToggle={toggleCourse} />)}
            </div>
          </div>
        </div>
      </section>

      <section className="card reveal">
        <div className="card-head"><div><h2>What should be added automatically?</h2><p>New items of these kinds, for your subjects, go straight to your calendar.</p></div></div>
        <div className="card-body grid gap-3 sm:grid-cols-2">
          {SWITCHES.map((s) => {
            const on = !!prefs.data[s.key];
            const Icon = s.icon;
            return (
              <button key={s.key} type="button" onClick={() => savePref.mutate({ [s.key]: !on })} className={`switch-row ${on ? "on" : ""}`} aria-pressed={on}>
                <span className="icon-tile" style={{ width: 40, height: 40, background: `color-mix(in srgb, ${s.color} 12%, #fff)`, color: s.color }}><Icon /></span>
                <span className="min-w-0 flex-1"><b>{s.title}</b><small>{s.text}</small></span>
                <span className={`switch ${on ? "on" : ""}`} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>

      <section className="card reveal">
        <div className="card-head">
          <div><h2>Upcoming items</h2><p>Ticked items go to your calendar. Untick any you do not want.</p></div>
          <span className="chip chip-acc">{ticked} ticked</span>
        </div>
        <div className="card-body space-y-2">
          {items.length === 0 && <EmptyState icon={CalendarCheck}>Nothing upcoming.</EmptyState>}
          {items.map((i) => {
            const c = catOf(i.category);
            return (
              <button key={i.type + i.ref} type="button" onClick={() => savePick.mutate({ type: i.type, ref: i.ref, picked: !i.picked })}
                className={`switch-row ${i.picked ? "on" : ""}`} style={{ padding: "12px 14px" }} aria-pressed={i.picked}>
                <Tick on={i.picked} />
                <span className="min-w-0 flex-1">
                  <b className="truncate">{i.title}</b>
                  <small>{niceDate(i.date)}{i.start ? ` · ${i.start}${i.end ? " - " + i.end : ""}` : ""}{i.venue ? ` · ${i.venue}` : ""}</small>
                </span>
                <span className={`chip ${c.cat}`}><span className="dot" />{i.category === "LECTURE_ALTERATION" ? "Change" : c.label}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
