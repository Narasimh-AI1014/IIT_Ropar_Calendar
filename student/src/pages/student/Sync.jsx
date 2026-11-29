import { useState } from "react";
import { useGoogleLogin } from "@react-oauth/google";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BellRing, CalendarCheck, CircleCheck, Globe, Link2, RefreshCw, ShieldCheck, SlidersHorizontal, Unlink } from "lucide-react";
import { http } from "../../api/http";
import { useAuth } from "../../context/AuthContext";
import { Alert, Button, ButtonLink, PageHero, useConfirm, useToast } from "../../components/ui";

const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.app.created";

const FEATURES = [
  { icon: SlidersHorizontal, title: "You choose", text: "Pick your electives and the kinds of items you want on the Courses tab." },
  { icon: BellRing, title: "Google reminders", text: "Items show up in Google Calendar, which reminds you before each one." },
  { icon: ShieldCheck, title: "Safe by design", text: "It only creates its own calendar, called University Timetable. Your other calendars are never touched." },
];

const errText = (e) => e?.response?.data?.message || e?.message || "Something went wrong. Please try again.";

export default function Sync() {
  const { user } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();
  const qc = useQueryClient();
  const key = ["google-status", user?.email];
  const [error, setError] = useState("");

  const status = useQuery({ queryKey: key, queryFn: () => http.get("/student/me/google/status") });

  const connect = useMutation({
    mutationFn: (code) => http.post("/student/me/google/connect", { code }),
    onSuccess: () => { setError(""); qc.invalidateQueries({ queryKey: key }); toast("Google Calendar connected."); },
    onError: (e) => setError(errText(e)),
  });

  const disconnect = useMutation({
    mutationFn: () => http.delete("/student/me/google"),
    onSuccess: () => { setError(""); qc.invalidateQueries({ queryKey: key }); toast("Disconnected from Google Calendar.", "info"); },
    onError: (e) => setError(errText(e)),
  });

  const [report, setReport] = useState("");
  const syncNow = useMutation({
    mutationFn: () => http.post("/student/me/google/sync"),
    onSuccess: (r) => {
      setError("");
      setReport(
        r?.skipped
          ? "Not connected yet."
          : r?.started
          ? "Sync started. Check your calendar in a minute."
          : `Done. ${r.added} added, ${r.updated} updated, ${r.removed} removed.` +
            (r.failed ? ` ${r.failed} could not be synced.` : "")
      );
      qc.invalidateQueries({ queryKey: key });
    },
    onError: (e) => { setReport(""); setError(errText(e)); },
  });

  const login = useGoogleLogin({
    flow: "auth-code",
    scope: CALENDAR_SCOPE,
    onSuccess: ({ code }) => connect.mutate(code),
    onError: () => setError("Google sign-in was cancelled or failed. Please try again."),
  });

  const connected = status.data?.connected === true;
  const busy = connect.isPending || disconnect.isPending || syncNow.isPending;

  const askDisconnect = async () => {
    const ok = await confirm({
      title: "Disconnect Google Calendar?",
      message: "This removes the University Timetable calendar from your Google Calendar. You can connect again at any time.",
      icon: Unlink,
      confirmLabel: "Disconnect",
      cancelLabel: "Stay connected",
    });
    if (ok) disconnect.mutate();
  };

  return (
    <div className="space-y-7">
      <PageHero
        eyebrow="Google Calendar"
        title="Sync with Google Calendar"
        lead="Connect once. Your course choices and preferences decide what is added."
        aside={
          <div className="glass-dark flex items-center gap-4 rounded-3xl p-5">
            <span className="icon-tile solid" style={{ width: 52, height: 52 }}><Globe /></span>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#ffd27a" }}>Status</p>
              <p className="display flex items-center gap-2 text-xl" style={{ color: "#fff" }}>
                {status.isLoading ? "Checking…" : connected ? <><span className="pulse-dot" style={{ "--c": "#4ade80" }} /> Connected</> : "Not connected"}
              </p>
            </div>
          </div>
        }
      />

      <section className="card rise overflow-hidden">
        {status.isLoading ? (
          <div className="card-body space-y-3"><div className="skel" style={{ height: 22, width: "40%" }} /><div className="skel" style={{ height: 14, width: "70%" }} /><div className="skel" style={{ height: 42, width: 260 }} /></div>
        ) : connected ? (
          <div className="card-body space-y-5">
            <div className="flex flex-wrap items-center gap-4">
              <div className="grid h-14 w-14 place-items-center rounded-2xl" style={{ background: "linear-gradient(135deg,#18b47b,#0c8a5b)", color: "#fff", boxShadow: "0 10px 22px rgba(12,138,91,.3)" }}>
                <CalendarCheck />
              </div>
              <div className="min-w-0 flex-1">
                <p className="display text-xl">Connected</p>
                <p className="text-sm muted">Your calendar “{status.data.calendarName}” is ready in Google Calendar.</p>
              </div>
              <span className="chip chip-ok"><span className="dot" />Active</span>
            </div>
            <div className="rounded-2xl p-4 text-sm" style={{ background: "var(--bg)", color: "var(--ink-2)" }}>
              {status.data.lastSyncAt ? <>Last synced: <b>{new Date(status.data.lastSyncAt).toLocaleString()}</b></> : "Nothing synced yet. It starts automatically; you can also press Sync now."}
            </div>
            {status.data.lastError && <Alert tone="warn">{status.data.lastError}</Alert>}
            {report && <Alert tone="ok">{report}</Alert>}
            <div className="flex flex-wrap gap-2.5">
              <Button disabled={busy} loading={syncNow.isPending} icon={RefreshCw} iconClass="i-spin" onClick={() => { setReport(""); syncNow.mutate(); }}>{syncNow.isPending ? "Syncing…" : "Sync now"}</Button>
              <ButtonLink to="/preferences" variant="secondary" icon={SlidersHorizontal}>Choose what to add</ButtonLink>
              <Button variant="danger" disabled={busy} loading={disconnect.isPending} icon={Unlink} onClick={askDisconnect}>{disconnect.isPending ? "Disconnecting…" : "Disconnect"}</Button>
            </div>
          </div>
        ) : (
          <div className="grid items-center gap-6 p-6 md:grid-cols-[1fr_auto]">
            <div>
              <h2 className="display text-xl">Connect your Google Calendar</h2>
              <p className="mt-1 text-sm muted">Press the button, choose your college Google account, and allow access. You only do this once.</p>
            </div>
            <Button size="lg" disabled={busy} loading={connect.isPending} icon={Link2} onClick={() => { setError(""); login(); }}>{connect.isPending ? "Connecting…" : "Connect Google Calendar"}</Button>
          </div>
        )}
        {error && <div className="px-6 pb-6"><Alert>{error}</Alert></div>}
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, text }, i) => (
          <div key={title} className="card card-hover reveal p-5" style={{ "--i": i }}>
            <span className="icon-tile"><Icon /></span>
            <p className="display mt-4 text-base">{title}</p>
            <p className="mt-1 text-sm muted">{text}</p>
          </div>
        ))}
      </section>

      <p className="flex items-center gap-2 text-xs faint">
        <CircleCheck size={16} /> Your calendar only receives items that match your courses and preferences.
      </p>
    </div>
  );
}
