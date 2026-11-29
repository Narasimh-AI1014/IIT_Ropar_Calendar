import { useEffect, useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import { CalendarDays, FileSpreadsheet, Landmark, MapPin, Pencil, Plus, Save, Search, Trash2, Upload, Users } from "lucide-react";
import { campusApi } from "../api/campusApi";
import { Alert, Button, DateBlock, EmptyState, Field, Modal, PageHero, SkeletonRows, todayISO, useConfirm, useToast } from "../components/ui";
import { CAMPUS_CATEGORIES, campusCat } from "../lib/campusCategories";

const APPLIES = ["All students", "UG and M.Sc. only", "UG and PG students", "New students", "Continuing students", "Faculty"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const EMPTY = { title: "", category: "ACADEMIC", date: "", endDate: "", appliesTo: "All students", venue: "", description: "", followsDay: "" };
const errMsg = (e) => e.response?.data?.message || e.message || "Something went wrong.";

const when = (i) => {
  const s = format(parseISO(i.date), "EEE d MMM yyyy");
  return i.endDate && i.endDate !== i.date ? `${s} to ${format(parseISO(i.endDate), "EEE d MMM yyyy")}` : s;
};

function ItemForm({ initial, onCancel, onSaved }) {
  const [f, setF] = useState({ ...EMPTY, ...initial });
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = [];
    if (!f.title.trim()) errs.push("Please enter a title.");
    if (!f.date) errs.push("Please choose a start date.");
    if (f.endDate && f.date && f.endDate < f.date) errs.push("The end date is before the start date.");
    if (f.category === "SWAP" && !f.followsDay) errs.push("Choose which weekday timetable is followed.");
    setErrors(errs);
    if (errs.length) return;
    setSaving(true);
    try {
      await campusApi.save({ ...f, title: f.title.trim(), followsDay: f.category === "SWAP" ? f.followsDay : "" });
      onSaved(f.title.trim());
    } catch (err) {
      setErrors([errMsg(err)]);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {errors.length > 0 && <Alert>{errors.map((m) => <p key={m}>{m}</p>)}</Alert>}
      <Field label="Title"><input value={f.title} onChange={set("title")} className="inp" placeholder="e.g. Mid-semester examinations" data-autofocus /></Field>
      <div>
        <span className="field-label">Category</span>
        <div className="flex flex-wrap gap-2">
          {Object.entries(CAMPUS_CATEGORIES).map(([k, c]) => (
            <button type="button" key={k} onClick={() => setF({ ...f, category: k })} className={`filter-chip ${f.category === k ? "" : "off"}`} style={{ "--c": c.color }} aria-pressed={f.category === k}>
              <span className="dot" />{c.label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Start date"><input type="date" value={f.date} onChange={set("date")} className="inp" /></Field>
        <Field label="End date" optional><input type="date" value={f.endDate || ""} onChange={set("endDate")} className="inp" /></Field>
        {f.category === "SWAP" ? (
          <Field label="Follows the timetable of">
            <select value={f.followsDay} onChange={set("followsDay")} className="inp">
              <option value="">Choose a weekday</option>
              {DAYS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </Field>
        ) : (
          <Field label="Applies to">
            <input list="applies" value={f.appliesTo} onChange={set("appliesTo")} className="inp" />
            <datalist id="applies">{APPLIES.map((a) => <option key={a} value={a} />)}</datalist>
          </Field>
        )}
        <Field label="Venue" optional><input value={f.venue} onChange={set("venue")} className="inp" /></Field>
      </div>
      <Field label="Details" optional><textarea rows={2} value={f.description} onChange={set("description")} className="inp" /></Field>
      <div className="flex flex-col-reverse justify-end gap-2 pt-2 sm:flex-row">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" loading={saving} icon={Save}>{initial.id ? "Save changes" : "Add to calendar"}</Button>
      </div>
    </form>
  );
}

export default function CampusCalendar() {
  const confirm = useConfirm();
  const toast = useToast();
  const fileRef = useRef(null);
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [showPast, setShowPast] = useState(false);
  const [query, setQuery] = useState("");
  const [off, setOff] = useState([]);
  const [imp, setImp] = useState(null); // { busy, result }

  const load = () => campusApi.list().then(setItems).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const pickFile = async (file) => {
    if (!file) return;
    setError("");
    if (!/\.(csv|xlsx|xls|xlsm)$/i.test(file.name)) { setError("Please upload a CSV or Excel file."); return; }
    setImp({ busy: true, result: null, name: file.name });
    try {
      setImp({ busy: false, result: await campusApi.uploadImport(file), name: file.name });
    } catch (e) {
      setImp(null); setError(errMsg(e));
    }
  };

  const confirmImport = async () => {
    setImp({ ...imp, busy: true });
    try {
      const res = await campusApi.confirmImport(imp.result.importId);
      setImp(null); toast(`${res.saved} items saved to the campus calendar.`);
      load();
    } catch (e) {
      setImp({ ...imp, busy: false }); setError(errMsg(e));
    }
  };

  const remove = async (i) => {
    const ok = await confirm({ title: `Delete “${i.title}”?`, message: "Students will no longer see it on their Campus tab.", icon: Trash2, confirmLabel: "Delete item", cancelLabel: "Keep it" });
    if (!ok) return;
    try { await campusApi.remove(i.id); toast("Item deleted."); load(); } catch (e) { setError(errMsg(e)); }
  };

  const today = todayISO();
  const all = items || [];
  const shown = all
    .filter((i) => showPast || (i.endDate || i.date) >= today)
    .filter((i) => !off.includes(i.category))
    .filter((i) => !query || i.title.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => a.date.localeCompare(b.date));
  const res = imp?.result;
  const toggleCat = (k) => setOff(off.includes(k) ? off.filter((x) => x !== k) : [...off, k]);
  let lastMonth = null;

  return (
    <div className="space-y-6">
      <PageHero
        crumbs={[{ label: "Home", to: "/" }, { label: "Campus calendar" }]}
        eyebrow="Institute calendar"
        title="Campus calendar"
        lead="Academic dates, exams, vacations and timetable changes. Students see these on their Campus tab."
        actions={
          <>
            <Button variant="glass" icon={Upload} onClick={() => fileRef.current?.click()}>Import from Excel</Button>
            <Button variant="gold" icon={Plus} iconClass="i-spin" onClick={() => setEditing({})}>Add item</Button>
            <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls,.xlsm" className="hidden" onChange={(e) => { pickFile(e.target.files[0]); e.target.value = ""; }} />
          </>
        }
      />

      {error && <Alert>{error}</Alert>}

      <div className="card space-y-4 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inp-wrap w-full sm:w-72">
            <Search />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search items" className="inp" aria-label="Search items" />
          </div>
          <button type="button" className={`switch-row ${showPast ? "on" : ""}`} style={{ width: "auto", padding: "8px 14px" }} onClick={() => setShowPast(!showPast)} aria-pressed={showPast}>
            <span className={`switch ${showPast ? "on" : ""}`} aria-hidden="true" /><b>Show past items</b>
          </button>
          {items && <span className="chip chip-acc ml-auto">{shown.length} shown</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(CAMPUS_CATEGORIES).map(([k, c]) => (
            <button key={k} className={`filter-chip ${off.includes(k) ? "off" : ""}`} style={{ "--c": c.color }} onClick={() => toggleCat(k)} aria-pressed={!off.includes(k)}>
              <span className="dot" />{c.label}
            </button>
          ))}
        </div>
      </div>

      <section className="card overflow-hidden">
        {!items && !error && <SkeletonRows rows={4} />}
        {items && shown.length === 0 && (
          <EmptyState icon={Landmark} title="Nothing to show" action={<Button icon={Plus} onClick={() => setEditing({})}>Add an item</Button>}>
            {all.length && !showPast ? "No upcoming items. Turn on “Show past items” to see earlier dates." : "Import the campus calendar from Excel, or add an item."}
          </EmptyState>
        )}

        {shown.map((i, idx) => {
          const c = campusCat(i.category);
          const month = format(parseISO(i.date), "MMMM yyyy");
          const showMonth = month !== lastMonth;
          lastMonth = month;
          const past = (i.endDate || i.date) < today;
          return (
            <div key={i.id}>
              {showMonth && <div className="month-head">{month}</div>}
              <div className={`row ${c.cat} rise`} style={{ "--i": Math.min(idx, 8) }}>
                <DateBlock date={i.date} past={past} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="row-title">{i.title}</p>
                    <span className={`chip ${c.cat}`}><span className="dot" />{c.label}</span>
                  </div>
                  <div className="row-meta">
                    <span><CalendarDays /> {when(i)}</span>
                    <span><Users /> {i.category === "SWAP" ? `Follows the ${i.followsDay} timetable` : i.appliesTo || "All students"}</span>
                    {i.venue && <span><MapPin /> {i.venue}</span>}
                  </div>
                  {i.description && <p className="row-desc">{i.description}</p>}
                </div>
                <div className="row-actions">
                  <Button variant="secondary" size="sm" icon={Pencil} onClick={() => setEditing(i)}>Edit</Button>
                  <Button variant="danger" size="sm" icon={Trash2} onClick={() => remove(i)}>Delete</Button>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Add / edit modal */}
      <Modal open={!!editing} onClose={() => setEditing(null)} wide icon={editing?.id ? Pencil : Plus} title={editing?.id ? "Edit calendar item" : "Add a calendar item"} sub="Students see this on their Campus tab.">
        {editing && (
          <ItemForm key={editing.id || "new"} initial={editing} onCancel={() => setEditing(null)}
            onSaved={(t) => { setEditing(null); toast(`“${t}” saved.`); load(); }} />
        )}
      </Modal>

      {/* Import review modal */}
      <Modal open={!!imp} onClose={() => !imp?.busy && setImp(null)} wide icon={FileSpreadsheet} title="Review import" sub={imp?.name}
        footer={res && (
          <>
            <Button variant="secondary" onClick={() => setImp(null)}>Cancel</Button>
            <Button onClick={confirmImport} loading={imp.busy} disabled={res.summary.ready === 0} icon={Save}>Confirm and save {res.summary.ready} items</Button>
          </>
        )}>
        {imp?.busy && !res && <div className="space-y-3"><div className="skel" style={{ height: 20, width: "50%" }} /><div className="skel" style={{ height: 200 }} /></div>}
        {res && (
          <div className="space-y-4">
            {res.demo && <Alert tone="info">Demo mode: your file was not read. When the backend is connected, this shows what the server found.</Alert>}
            <div className="flex flex-wrap gap-2">
              <span className="chip chip-plain">{res.summary.total} rows</span>
              <span className="chip chip-ok">{res.summary.ready} ready</span>
              {res.summary.withProblems > 0 && <span className="chip chip-bad">{res.summary.withProblems} with problems (skipped)</span>}
            </div>
            <div className="tbl-wrap" style={{ maxHeight: 360 }}>
              <table className="tbl">
                <thead><tr>{["Line", "Title", "When", "Category", "Applies to", "Problems"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>
                  {res.rows.slice(0, 50).map((r) => (
                    <tr key={r.line} className={r.errors?.length ? "bad" : ""}>
                      <td className="faint">{r.line}</td>
                      <td style={{ fontWeight: 650, color: "var(--ink)" }}>{r.title}</td>
                      <td className="whitespace-nowrap">{r.date ? when(r) : "-"}</td>
                      <td>{CAMPUS_CATEGORIES[r.category] ? <span className={`chip ${campusCat(r.category).cat}`}><span className="dot" />{campusCat(r.category).label}</span> : r.category}</td>
                      <td>{r.appliesTo}</td>
                      <td style={{ color: "var(--bad)", fontSize: 12.5 }}>{(r.errors || []).join(", ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
