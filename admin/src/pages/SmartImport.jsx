import { useRef, useState } from "react";
import { AlertTriangle, CalendarDays, ClipboardList, FileSpreadsheet, Info, Landmark, PartyPopper, RotateCcw, Save, Upload } from "lucide-react";
import { adminApi } from "../api/adminApi";
import { Alert, Button, ButtonLink, PageHero, SuccessCard } from "../components/ui";

const KINDS = [
  ["auto", "Let the server detect"],
  ["classes", "Weekly class timetable"],
  ["exam", "Exam schedule"],
  ["event", "Event or programme"],
  ["quiz", "Quiz"],
  ["enrolment", "Student enrolments"],
];
const KIND_LABEL = Object.fromEntries(KINDS);
const DAY_NAME = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const errMsg = (e) => e.response?.data?.message || e.message || "Something went wrong.";

function Banner({ tone = "amber", icon, children }) {
  const map = { red: "bad", blue: "info", amber: "warn" };
  return <Alert tone={map[tone] || "warn"} icon={icon}>{children}</Alert>;
}

const FILE_TYPES = [
  ["Weekly class timetable", "Course code, weekday, time, room", CalendarDays],
  ["Exam schedule", "Course code, date, time, venue", ClipboardList],
  ["Events & quizzes", "Title, date, time, venue, audience", PartyPopper],
];

export default function SmartImport() {
  const inputRef = useRef(null);
  const [kind, setKind] = useState("auto");
  const [upload, setUpload] = useState(null); // { importId, fileName, sheets, demo }
  const [analysis, setAnalysis] = useState(null); // what the server found
  const [sheet, setSheet] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [onlyProblems, setOnlyProblems] = useState(false);

  const reset = () => {
    setUpload(null); setAnalysis(null); setSaved(null); setError(""); setOnlyProblems(false); setSheet("");
  };

  const handleFile = async (file) => {
    setError(""); setSaved(null);
    if (!file) return;
    if (!/\.(csv|tsv|xlsx|xls|xlsm|ods)$/i.test(file.name)) {
      setError("Please upload a CSV or Excel file.");
      return;
    }
    setBusy(true);
    try {
      const res = await adminApi.uploadImport(file, kind);
      setUpload({ importId: res.importId, fileName: res.fileName, sheets: res.sheets || [], demo: !!res.demo });
      setAnalysis(res.analysis);
      setSheet(res.analysis.sheet);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const reanalyze = async (next) => {
    setBusy(true); setError("");
    try {
      setAnalysis(await adminApi.analyzeImport(upload.importId, next));
      setSheet(next.sheet);
      setKind(next.kind);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setSaving(true); setError("");
    try {
      const res = await adminApi.confirmImport(upload.importId, { sheet, kind });
      setSaved(res.saved);
      setUpload(null); setAnalysis(null);
    } catch (e) {
      setError("Saving failed: " + errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const sum = analysis?.summary;
  const blocked = !!analysis?.blockedReason;
  const rows = analysis?.rows || [];
  const shown = onlyProblems ? rows.filter((r) => r.errors?.length || r.warnings?.length) : rows;

  const step = saved !== null ? 3 : upload ? 2 : 1;
  const stepCls = (n) => `stepper-item ${step === n ? "on" : step > n ? "done" : ""}`;

  return (
    <div className="space-y-6">
      <PageHero
        crumbs={[{ label: "Home", to: "/" }, { label: "Import data" }]}
        eyebrow="Smart import"
        title="Import data"
        lead="Upload a timetable, exam schedule, event list, quiz or enrolment file. The server reads it and shows what it found. You check it, then confirm."
      >
        <div className="stepper mt-5" style={{ color: "#fff" }} aria-label="Import progress">
          {[["Upload", 1], ["Review", 2], ["Saved", 3]].map(([l, n], i) => (
            <span key={l} className="contents">
              {i > 0 && <span className="stepper-line" style={{ background: "rgba(255,255,255,.25)" }} />}
              <span className={stepCls(n)} style={{ color: step >= n ? "#fff" : "#9fb0cc" }}><i>{step > n ? "✓" : n}</i>{l}</span>
            </span>
          ))}
        </div>
      </PageHero>

      {error && <Banner tone="red">{error}</Banner>}

      {saved !== null && (
        <div className="mx-auto max-w-2xl">
          <SuccessCard
            title="Import saved"
            action={<><Button icon={RotateCcw} iconClass="i-spin" onClick={reset}>Import another file</Button><ButtonLink to="/campus" variant="secondary" icon={Landmark}>Campus calendar</ButtonLink></>}
          >
            {saved} items were saved. Students will see them at their next sync.
          </SuccessCard>
        </div>
      )}

      {!upload && saved === null && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="card rise">
            <div className="card-head">
              <div className="flex items-center gap-3">
                <span className="step-num">1</span>
                <div><h2>Upload your file</h2><p>CSV or Excel (.xlsx, .xls, .xlsm, .ods)</p></div>
              </div>
            </div>
            <div className="card-body space-y-5">
              <div>
                <span className="field-label">What is in this file?</span>
                <div className="flex flex-wrap gap-2">
                  {KINDS.map(([v, l]) => (
                    <button key={v} type="button" className={`filter-chip ${kind === v ? "" : "off"}`} onClick={() => setKind(v)} aria-pressed={kind === v}><span className="dot" />{l}</button>
                  ))}
                </div>
                <span className="field-hint">If unsure, leave it on “Let the server detect”.</span>
              </div>

              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inputRef.current?.click(); } }}
                role="button"
                tabIndex={0}
                aria-label="Upload a file"
                className={`drop ${dragging ? "drag" : ""}`}
              >
                <div className="drop-ico">{busy ? <span className="spin inline-block h-8 w-8 rounded-full border-4 border-white/40 border-t-white" /> : <Upload />}</div>
                <p className="display mt-5 text-lg">{busy ? "Uploading and reading…" : dragging ? "Drop it here" : "Drag a file here, or click to browse"}</p>
                <p className="mt-1 text-sm muted">Nothing is saved until you confirm.</p>
                <span className="btn btn-primary mt-5"><FileSpreadsheet className="i-pop" /><span className="label">Choose file</span></span>
                <input ref={inputRef} type="file" accept=".csv,.tsv,.xlsx,.xls,.xlsm,.ods" className="hidden" onChange={(e) => { handleFile(e.target.files[0]); e.target.value = ""; }} />
              </div>
            </div>
          </section>

          <aside className="card rise" style={{ "--i": 1 }}>
            <div className="card-head"><div><h3>Files you can import</h3><p>Typical columns the reader looks for</p></div></div>
            <ul className="m-0 list-none p-0">
              {FILE_TYPES.map(([t, c, Icon]) => (
                <li key={t} className="row" style={{ alignItems: "center" }}>
                  <span className="icon-tile" style={{ width: 40, height: 40 }}><Icon /></span>
                  <span><b className="text-sm">{t}</b><small className="block text-xs muted">{c}</small></span>
                </li>
              ))}
            </ul>
            <div className="card-foot"><Alert tone="info" icon={Info}>Student enrolment files can be uploaded for checking but cannot be imported yet.</Alert></div>
          </aside>
        </div>
      )}

      {upload && analysis && (
        <>
          {upload.demo && <Banner tone="blue" icon={Info}>Demo mode: this is sample data and your file was not read. When the backend is connected, this screen shows what the server really found in your file.</Banner>}

          <div className="card rise flex flex-wrap items-center gap-4 p-4">
            <div className="flex items-center gap-3">
              <span className="icon-tile solid"><FileSpreadsheet /></span>
              <div><b className="text-sm">{upload.fileName}</b><span className="block text-xs muted">Uploaded for review</span></div>
            </div>
            {upload.sheets.length > 1 && (
              <label className="flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--ink-2)" }}>
                Sheet
                <select value={sheet} disabled={busy} onChange={(e) => reanalyze({ sheet: e.target.value, kind })} className="inp" style={{ width: "auto", maxWidth: 240, height: 38 }}>
                  {upload.sheets.map((s) => <option key={s.name} value={s.name}>{s.name} ({s.rows} rows)</option>)}
                </select>
              </label>
            )}
            <label className="flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--ink-2)" }}>
              This file is
              <select value={kind} disabled={busy} onChange={(e) => reanalyze({ sheet, kind: e.target.value })} className="inp" style={{ width: "auto", height: 38 }}>
                {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            {busy && <span className="spin inline-block h-5 w-5 rounded-full border-2 border-current border-t-transparent" style={{ color: "var(--acc-600)" }} />}
            <span className="chip chip-acc ml-auto">Server detected: {KIND_LABEL[analysis.kind] || analysis.kind}</span>
          </div>

          {blocked && <Banner tone="red">{analysis.blockedMessage || "The server cannot import this sheet as it is. Pick another sheet or file."}</Banner>}
          {(analysis.issues || []).map((i) => <Banner key={i} icon={AlertTriangle}>{i}</Banner>)}

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[["Rows found", sum.total, "var(--acc-600)"], ["Ready", sum.ready, "var(--ok)"], ["With notes", sum.withNotes, "#c97a00"], ["With problems", sum.withProblems, "var(--bad)"]].map(([l, v, c], i) => (
              <div key={l} className="stat rise" style={{ "--c": c, "--i": i }}>
                <div className="stat-top"><span>{l}</span></div>
                <div className="stat-val">{v}</div>
                <div className="stat-bar"><i style={{ width: `${sum.total ? Math.max(4, (100 * v) / sum.total) : 4}%` }} /></div>
              </div>
            ))}
          </div>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="display text-lg">What the server found</h2>
              <button type="button" className={`switch-row ml-auto ${onlyProblems ? "on" : ""}`} style={{ width: "auto", padding: "8px 14px" }} onClick={() => setOnlyProblems(!onlyProblems)} aria-pressed={onlyProblems}>
                <span className={`switch ${onlyProblems ? "on" : ""}`} aria-hidden="true" /><b>Only rows with notes or problems</b>
              </button>
            </div>
            <div className="tbl-wrap" style={{ maxHeight: 560 }}>
              <table className="tbl">
                <thead><tr>{["Line", "Status", "Title", "When", "Venue", "Type", "People", "Notes"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>
                  {shown.map((r) => {
                    const hasErr = r.errors?.length > 0;
                    const hasWarn = r.warnings?.length > 0;
                    return (
                      <tr key={r.line} className={hasErr ? "bad" : ""}>
                        <td className="faint">{r.line}</td>
                        <td><span className={`chip ${hasErr ? "chip-bad" : hasWarn ? "chip-warn" : "chip-ok"}`}><span className="dot" />{hasErr ? "Error" : hasWarn ? "Check" : "OK"}</span></td>
                        <td style={{ minWidth: 180, fontWeight: 650, color: "var(--ink)" }}>{r.title || "-"}</td>
                        <td className="whitespace-nowrap">
                          {analysis.kind === "classes" ? DAY_NAME[r.day] || "-" : r.date || "-"}
                          <span className="block text-xs muted">{r.start ? `${r.start} – ${r.end || "?"}` : "all day"}</span>
                        </td>
                        <td>{r.venue}</td>
                        <td>{r.category && <span className="chip chip-plain">{r.category}</span>}</td>
                        <td style={{ minWidth: 140, fontSize: 12.5 }}>{r.people}</td>
                        <td style={{ minWidth: 200, fontSize: 12.5 }}>
                          {(r.errors || []).map((e) => <p key={e} style={{ color: "var(--bad)" }}>{e}</p>)}
                          {(r.warnings || []).map((w) => <p key={w} style={{ color: "var(--warn)" }}>{w}</p>)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {sum.total > rows.length && <p className="field-hint">Showing the first {rows.length} rows. All {sum.total} rows will be imported.</p>}
          </section>

          <div className="card glass sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 p-4">
            <Button variant="secondary" onClick={reset}>Choose a different file</Button>
            <div className="flex flex-wrap items-center gap-3">
              {sum.withProblems > 0 && !blocked && <p className="text-sm muted">{sum.withProblems} rows with problems will be skipped.</p>}
              <Button size="lg" onClick={confirm} loading={saving} disabled={sum.ready === 0 || blocked || busy} icon={Save}>Confirm and import {sum.ready} items</Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
