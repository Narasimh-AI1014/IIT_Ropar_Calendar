import { useState } from "react";
import { Link } from "react-router-dom";
import { useGoogleLogin } from "@react-oauth/google";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Globe, CircleCheck, ShieldCheck, SlidersHorizontal, CalendarCheck, BellRing } from "lucide-react";
import { http } from "../../api/http";
import { useAuth } from "../../context/AuthContext";

const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.app.created";

const FEATURES = [
  { icon: SlidersHorizontal, title: "You choose", text: "Pick your electives and the kinds of items you want on the Courses tab." },
  { icon: BellRing, title: "Google reminders", text: "Items show up in Google Calendar, which reminds you before each one." },
  { icon: ShieldCheck, title: "Safe by design", text: "It only creates its own calendar, called University Timetable. Your other calendars are never touched." },
];

const errText = (e) => e?.response?.data?.message || e?.message || "Something went wrong. Please try again.";

export default function Sync() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["google-status", user?.email];
  const [error, setError] = useState("");

  const status = useQuery({ queryKey: key, queryFn: () => http.get("/student/me/google/status") });

  const connect = useMutation({
    mutationFn: (code) => http.post("/student/me/google/connect", { code }),
    onSuccess: () => { setError(""); qc.invalidateQueries({ queryKey: key }); },
    onError: (e) => setError(errText(e)),
  });

  const disconnect = useMutation({
    mutationFn: () => http.delete("/student/me/google"),
    onSuccess: () => { setError(""); qc.invalidateQueries({ queryKey: key }); },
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

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-brand-600 to-brand-700 p-6 text-white shadow-sm">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15">
            <Globe className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Google Calendar</h1>
            <p className="text-sm text-brand-100">Connect once. Your choices decide what is added.</p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm">
        {status.isLoading ? (
          <p className="text-sm text-gray-500">Checking your connection...</p>
        ) : connected ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-green-100 text-green-700">
                <CalendarCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Connected</p>
                <p className="text-sm text-gray-500">
                  Your calendar "{status.data.calendarName}" is ready in Google Calendar.
                </p>
              </div>
            </div>
            <p className="text-sm text-gray-500">
              {status.data.lastSyncAt
                ? "Last synced: " + new Date(status.data.lastSyncAt).toLocaleString()
                : "Nothing synced yet. It starts automatically; you can also press Sync now."}
            </p>
            {status.data.lastError && <p className="text-sm text-amber-700">{status.data.lastError}</p>}
            {report && <p className="text-sm text-green-700">{report}</p>}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => { setReport(""); syncNow.mutate(); }}
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {syncNow.isPending ? "Syncing..." : "Sync now"}
              </button>
              <Link to="/preferences" className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white">
                Choose what to add
              </Link>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("Disconnect and remove the University Timetable calendar from Google Calendar?")) {
                    disconnect.mutate();
                  }
                }}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                {disconnect.isPending ? "Disconnecting..." : "Disconnect"}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-gray-900">Connect your Google Calendar</h2>
            <p className="text-sm text-gray-500">
              Press the button, choose your college Google account, and allow access. You only do this once.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => { setError(""); login(); }}
              className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {connect.isPending ? "Connecting..." : "Connect Google Calendar"}
            </button>
          </div>
        )}
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <Icon className="h-5 w-5" />
            </div>
            <p className="mt-3 font-medium text-gray-900">{title}</p>
            <p className="mt-1 text-sm text-gray-500">{text}</p>
          </div>
        ))}
      </section>

      <p className="flex items-center gap-2 text-xs text-gray-400">
        <CircleCheck className="h-4 w-4" /> Your calendar only receives items that match your courses and preferences.
      </p>
    </div>
  );
}
