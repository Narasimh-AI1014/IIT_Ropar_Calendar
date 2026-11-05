import { useEffect, useMemo, useState } from "react";
import { CircleCheck, AlertTriangle, Loader2, RotateCcw, Search, X } from "lucide-react";
import { facultyApi } from "../api/facultyApi";

const CATEGORIES = [
  ["QUIZ", "Quiz or test", "For students of the courses you choose."],
  ["CLASS_CHANGE", "Class change", "Extra class, moved class or cancelled class."],
  ["EVENT", "Announcement or conference", "Talks, conferences, notices. Usually for everyone."],
];

const EMPTY = {
  title: "", category: "QUIZ", date: "", start: "", end: "", venue: "", description: "",
  audience: "COURSES", courses: [], notify: true,
};

const inputCls =
  "w-full rounded-lg border bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100";

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-gray-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-gray-400">{hint}</span>}
    </label>
  );
}

function validate(f) {
  const errs = [];
  if (!f.title.trim()) errs.push("Please enter a title.");
  if (!f.date) errs.push("Please choose a date.");
  if (f.start && f.end && f.end <= f.start) errs.push("The end time must be after the start time.");
  if (f.end && !f.start) errs.push("Add a start time, or clear the end time.");
  if (f.audience === "COURSES" && f.courses.length === 0) errs.push("Choose at least one course, or choose Everyone.");
  return errs;
}

export default function CreateEvent() {
  const [courses, setCourses] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [f, setF] = useState(EMPTY);
  const [search, setSearch] = useState("");
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null);
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    facultyApi.getMyCourses().then(setCourses).catch((e) => setLoadError(e.response?.data?.message || e.message));
  }, []);

  const set = (key) => (e) => setF({ ...f, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  // Quizzes and class changes default to "my course students"; announcements default to everyone.
  const setCategory = (category) =>
    setF({ ...f, category, audience: category === "EVENT" ? "ALL" : "COURSES" });

  const toggleCourse = (code) =>
    setF({ ...f, courses: f.courses.includes(code) ? f.courses.filter((c) => c !== code) : [...f.courses, code] });

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || !courses) return [];
    return courses
      .filter((c) => !f.courses.includes(c.code) && (c.code.toLowerCase().includes(q) || String(c.title).toLowerCase().includes(q)))
      .slice(0, 12);
  }, [courses, search, f.courses]);

  const reach = courses ? courses.filter((c) => f.courses.includes(c.code)).reduce((a, c) => a + (c.students || 0), 0) : 0;

  const submit = async (e) => {
    e.preventDefault();
    setServerError("");
    const errs = validate(f);
    setErrors(errs);
    if (errs.length) return;

    const payload = {
      title: f.title.trim(),
      category: f.category,
      date: f.date,
      start: f.start || null,
      end: f.end || null,
      venue: f.venue.trim(),
      description: f.description.trim(),
      notify: f.notify,
      audience: { type: f.audience, courses: f.audience === "COURSES" ? f.courses : [] },
    };

    setSaving(true);
    try {
      const res = await facultyApi.createEvent(payload);
      setDone({ title: payload.title, reached: res.reached });
    } catch (err) {
      setServerError(err.response?.data?.message || err.message || "Could not save the post. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const again = () => {
    setF(EMPTY); setSearch(""); setErrors([]); setDone(null); setServerError("");
  };

  if (done) {
    return (
      <div className="max-w-2xl rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <CircleCheck className="mx-auto h-10 w-10 text-emerald-600" />
        <h2 className="mt-3 text-lg font-semibold text-emerald-900">Posted</h2>
        <p className="mt-1 text-sm text-emerald-800">
          "{done.title}" was saved.{" "}
          {typeof done.reached === "number" ? `It reaches ${done.reached} students.` : "Students will see it soon."}
        </p>
        <button onClick={again} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700">
          <RotateCcw className="h-4 w-4" /> Post something else
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Post to students</h1>
        <p className="mt-1 text-sm text-gray-500">
          A quiz reaches only students who picked that subject. An announcement or conference can go to everyone.
        </p>
      </div>

      {(errors.length > 0 || serverError || loadError) && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            {errors.map((m) => <p key={m}>{m}</p>)}
            {serverError && <p>{serverError}</p>}
            {loadError && <p>Could not load the course list: {loadError}</p>}
          </div>
        </div>
      )}

      <form onSubmit={submit} className="space-y-5 rounded-2xl border bg-white p-5 shadow-sm sm:p-6">
        <div>
          <p className="mb-2 text-sm font-medium text-gray-700">What are you posting?</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {CATEGORIES.map(([v, l, hint]) => (
              <button
                key={v}
                type="button"
                onClick={() => setCategory(v)}
                className={`rounded-xl border-2 p-3 text-left transition ${
                  f.category === v ? "border-brand-500 bg-brand-50" : "border-gray-200 hover:border-brand-200"
                }`}
              >
                <p className="text-sm font-semibold text-gray-900">{l}</p>
                <p className="mt-0.5 text-xs text-gray-500">{hint}</p>
              </button>
            ))}
          </div>
        </div>

        <Field label="Title">
          <input value={f.title} onChange={set("title")} placeholder="e.g. DSSR Quiz 1, or Conference on AI" className={inputCls} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Date">
            <input type="date" value={f.date} onChange={set("date")} className={inputCls} />
          </Field>
          <Field label="From" hint="Empty = all day.">
            <input type="time" value={f.start} onChange={set("start")} className={inputCls} />
          </Field>
          <Field label="To">
            <input type="time" value={f.end} onChange={set("end")} className={inputCls} />
          </Field>
        </div>

        <Field label="Room number or place">
          <input value={f.venue} onChange={set("venue")} placeholder="e.g. L-102 or Auditorium" className={inputCls} />
        </Field>

        <Field label="Details" hint="Optional. Syllabus, speakers, instructions, link.">
          <textarea value={f.description} onChange={set("description")} rows={3} className={inputCls} />
        </Field>

        <div>
          <p className="mb-2 text-sm font-medium text-gray-700">Who is this for?</p>
          <div className="mb-3 grid gap-2 sm:grid-cols-2">
            {[
              ["COURSES", "Students of certain courses", "Only students who picked those subjects"],
              ["ALL", "Everyone", "Every student on the site"],
            ].map(([v, l, hint]) => (
              <button
                key={v}
                type="button"
                onClick={() => setF({ ...f, audience: v })}
                className={`rounded-xl border-2 p-3 text-left transition ${
                  f.audience === v ? "border-brand-500 bg-brand-50" : "border-gray-200 hover:border-brand-200"
                }`}
              >
                <p className="text-sm font-semibold text-gray-900">{l}</p>
                <p className="text-xs text-gray-500">{hint}</p>
              </button>
            ))}
          </div>

          {f.audience === "COURSES" && (
            <div>
              {f.courses.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2">
                  {f.courses.map((code) => (
                    <span key={code} className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-3 py-1 text-xs font-medium text-white">
                      {code}
                      <button type="button" onClick={() => toggleCourse(code)} aria-label={`Remove ${code}`}>
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {!courses && !loadError && (
                <p className="flex items-center gap-2 text-sm text-gray-400"><Loader2 className="h-4 w-4 animate-spin" /> Loading courses...</p>
              )}
              {courses && courses.length === 0 && (
                <p className="rounded-lg bg-gray-100 p-3 text-sm text-gray-600">No courses found. Please contact the admin office.</p>
              )}

              {courses && courses.length > 0 && (
                <>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search a course by code or name, like CS506"
                      className={`${inputCls} pl-9`}
                    />
                  </div>
                  {search.trim() && matches.length === 0 && <p className="mt-2 text-sm text-gray-500">No course found.</p>}
                  <div className="mt-2 space-y-2">
                    {matches.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => { toggleCourse(c.code); setSearch(""); }}
                        className="flex w-full items-center gap-3 rounded-xl border-2 border-gray-200 p-3 text-left transition hover:border-brand-300"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-gray-900">{c.code} · {c.title}</p>
                        </div>
                        <span className="shrink-0 text-xs text-gray-500">{c.students} students</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {f.courses.length > 0 && (
                <p className="mt-2 text-sm font-medium text-brand-700">This will reach about {reach} students.</p>
              )}
            </div>
          )}
        </div>

        <label className="flex cursor-pointer items-start gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={f.notify} onChange={set("notify")} className="mt-0.5 h-4 w-4 accent-indigo-600" />
          <span>
            Add to students' Google Calendar automatically
            <span className="block text-xs text-gray-400">Students can still remove it from their own list.</span>
          </span>
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Post
          </button>
        </div>
      </form>
    </div>
  );
}
