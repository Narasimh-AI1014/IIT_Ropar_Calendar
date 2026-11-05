import { useEffect, useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { http } from "../../api/http";
import { useAuth } from "../../context/AuthContext";

const SWITCHES = [
  { key: "quiz", title: "Quizzes", text: "Quizzes posted for your subjects" },
  { key: "exam", title: "Exams", text: "Exam dates for your subjects" },
  { key: "change", title: "Class changes", text: "Rescheduled or cancelled lectures" },
  { key: "event", title: "Events", text: "Fests, talks and other campus events" },
];

const niceDate = (d) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });

const CAT = {
  QUIZ: "bg-amber-100 text-amber-800",
  EXAM: "bg-red-100 text-red-700",
  EVENT: "bg-blue-100 text-blue-700",
  LECTURE_ALTERATION: "bg-purple-100 text-purple-700",
};

function Tick({ on }) {
  return (
    <div
      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition ${
        on ? "border-brand-600 bg-brand-600 text-white" : "border-gray-300 text-transparent"
      }`}
    >
      <Check className="h-4 w-4" />
    </div>
  );
}

function CourseCard({ c, onToggle }) {
  return (
    <button
      type="button"
      onClick={() => onToggle(c)}
      className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${
        c.picked ? "border-brand-500 bg-brand-50" : "border-gray-200 bg-white hover:border-brand-200 hover:bg-gray-50"
      }`}
    >
      <Tick on={c.picked} />
      <div className="min-w-0">
        <p className="truncate font-medium text-gray-900">{c.name}</p>
        <p className="text-xs text-gray-500">
          {c.code}
          {c.level ? ` · ${c.level}` : ""}
          {c.enrolled ? " · Enrolled" : ""}
          {!c.hasSlots ? " · no timetable yet" : ""}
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

  if (sel.isLoading || prefs.isLoading || prof.isLoading || cat.isLoading)
    return <p className="text-sm text-gray-500">Loading your preferences...</p>;
  if (sel.isError || prefs.isError || prof.isError || cat.isError)
    return <p className="text-sm text-red-600">Could not load your page. Refresh or log in again.</p>;

  const programs = prof.data.programs || [];
  const departments = prof.data.departments || [];
  const chosenProgram = programs.find((p) => p.code === form.program);
  const maxYear = chosenProgram ? chosenProgram.years : 4;
  const hasProfile = !!prof.data.profile;
  const items = sel.data.items;
  const ticked = items.filter((i) => i.picked).length;
  const formOk = form.program && form.dept.trim().length >= 2 && form.year;

  const field = "w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Preferences</h1>
        <p className="mt-1 text-sm text-gray-500">
          Tell us who you are, pick your subjects, and choose what goes into your Google Calendar. Everything saves as you go.
        </p>
      </div>

      <section className={`rounded-3xl border bg-white p-5 shadow-sm ${hasProfile ? "border-gray-200" : "border-brand-300"}`}>
        <h2 className="text-lg font-semibold text-gray-900">About you</h2>
        <p className="mb-4 text-sm text-gray-500">
          {hasProfile
            ? "We use this to suggest subjects. You can still pick any subject below."
            : "Tell us once. We have filled in a guess from your email, so please check it."}
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-medium text-gray-600">
            Program
            <select
              className={`${field} mt-1`}
              value={form.program}
              onChange={(e) => setForm({ ...form, program: e.target.value, year: "" })}
            >
              <option value="">Choose...</option>
              {programs.map((p) => (
                <option key={p.code} value={p.code}>{p.label}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-gray-600">
            Department (like CS, EE, ME)
            <input
              className={`${field} mt-1 uppercase`}
              list="dept-list"
              maxLength={4}
              value={form.dept}
              onChange={(e) => setForm({ ...form, dept: e.target.value.toUpperCase() })}
              placeholder="CS"
            />
            <datalist id="dept-list">
              {departments.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </label>
          <label className="text-xs font-medium text-gray-600">
            Year
            <select className={`${field} mt-1`} value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}>
              <option value="">Choose...</option>
              {Array.from({ length: maxYear }, (_, i) => i + 1).map((y) => (
                <option key={y} value={y}>Year {y}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-gray-600">
            Sub-branch / specialisation (optional)
            <input
              className={`${field} mt-1`}
              maxLength={80}
              value={form.subgroup}
              onChange={(e) => setForm({ ...form, subgroup: e.target.value })}
              placeholder="e.g. Data Science"
            />
          </label>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button
            type="button"
            disabled={!formOk || saveProfile.isPending}
            onClick={() => saveProfile.mutate({ ...form, year: Number(form.year) })}
            className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            {saveProfile.isPending ? "Saving..." : hasProfile ? "Update" : "Save and show my subjects"}
          </button>
          {saveProfile.isSuccess && <span className="text-sm text-green-700">Saved</span>}
          {saveProfile.isError && (
            <span className="text-sm text-red-600">{saveProfile.error?.response?.data?.message || "Could not save. Check the details."}</span>
          )}
        </div>
      </section>

      <section className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Your subjects</h2>
            <p className="text-sm text-gray-500">Tap a subject to add or remove it. Only these go into your calendar.</p>
          </div>
          <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">{chosenCourses.length} selected</span>
        </div>

        {chosenCourses.length === 0 ? (
          <p className="mb-2 text-sm text-gray-500">You have not picked any subject yet.</p>
        ) : (
          <div className="mb-2 grid gap-3 sm:grid-cols-2">
            {chosenCourses.map((c) => (
              <CourseCard key={c.code} c={c} onToggle={toggleCourse} />
            ))}
          </div>
        )}

        {hasProfile && (
          <>
            <h3 className="mb-2 mt-5 text-sm font-semibold text-gray-700">Suggested for you</h3>
            {suggested.length === 0 ? (
              <p className="text-sm text-gray-500">No more suggestions. Use the search below to find other subjects.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {suggested.map((c) => (
                  <CourseCard key={c.code} c={c} onToggle={toggleCourse} />
                ))}
              </div>
            )}
          </>
        )}

        <h3 className="mb-2 mt-5 text-sm font-semibold text-gray-700">Find any other subject</h3>
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            className={`${field} pl-9`}
            placeholder="Search by name, code, or department (like EE)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {search.trim() && found.length === 0 && <p className="text-sm text-gray-500">No subject found.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {found.map((c) => (
            <CourseCard key={c.code} c={c} onToggle={toggleCourse} />
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">What should be added automatically?</h2>
        <p className="mb-3 text-sm text-gray-500">New items of these kinds, for your subjects, go straight to your calendar.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {SWITCHES.map((s) => {
            const on = !!prefs.data[s.key];
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => savePref.mutate({ [s.key]: !on })}
                className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${
                  on ? "border-brand-500 bg-brand-50" : "border-gray-200 bg-white hover:bg-gray-50"
                }`}
              >
                <Tick on={on} />
                <div className="min-w-0">
                  <p className="font-medium text-gray-900">{s.title}</p>
                  <p className="text-xs text-gray-500">{s.text}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Upcoming items</h2>
            <p className="text-sm text-gray-500">Ticked items go to your calendar. Untick any you do not want.</p>
          </div>
          <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">{ticked} ticked</span>
        </div>
        <div className="space-y-2">
          {items.length === 0 && <p className="text-sm text-gray-500">Nothing upcoming.</p>}
          {items.map((i) => (
            <button
              key={i.type + i.ref}
              type="button"
              onClick={() => savePick.mutate({ type: i.type, ref: i.ref, picked: !i.picked })}
              className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                i.picked ? "border-brand-300 bg-brand-50" : "border-gray-200 bg-white hover:bg-gray-50"
              }`}
            >
              <Tick on={i.picked} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-900">{i.title}</p>
                <p className="text-xs text-gray-500">
                  {niceDate(i.date)}
                  {i.start ? ` · ${i.start}${i.end ? " - " + i.end : ""}` : ""}
                  {i.venue ? ` · ${i.venue}` : ""}
                </p>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${CAT[i.category] || CAT.EVENT}`}>
                {i.category === "LECTURE_ALTERATION" ? "CHANGE" : i.category}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
