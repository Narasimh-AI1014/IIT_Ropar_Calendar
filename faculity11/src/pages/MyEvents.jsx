import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, AlertTriangle, CalendarX, MapPin } from "lucide-react";
import { facultyApi } from "../api/facultyApi";

const LABEL = { QUIZ: "Quiz or test", LECTURE_ALTERATION: "Class change", EVENT: "Announcement" };

export default function MyEvents() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = () =>
    facultyApi.getMyEvents().then(setEvents).catch((e) => setError(e.response?.data?.message || e.message));

  useEffect(() => { load(); }, []);

  const cancel = async (ev) => {
    if (!window.confirm(`Cancel "${ev.title}"? It will be removed from students' calendars.`)) return;
    setBusyId(ev.id);
    setError("");
    try {
      await facultyApi.cancelEvent(ev.id);
      await load();
    } catch (e) {
      setError("Could not cancel: " + (e.response?.data?.message || e.message));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My posts</h1>
        <p className="mt-1 text-sm text-gray-500">Quizzes, class changes and announcements you posted. Cancelling removes them from students' calendars.</p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {!events && !error && (
        <p className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading...</p>
      )}

      {events && events.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-gray-600">You have not posted anything yet.</p>
          <Link to="/events/new" className="mt-3 inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            Post something
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {(events || []).map((ev) => (
          <div key={ev.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-4 shadow-sm">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-gray-900">{ev.title}</p>
                <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">{LABEL[ev.category] || ev.category}</span>
              </div>
              <p className="mt-1 text-sm text-gray-600">
                {ev.date}{ev.start ? ` · ${ev.start}${ev.end ? ` - ${ev.end}` : ""}` : " · all day"}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-1 text-sm text-gray-500">
                {ev.venue && <><MapPin className="h-3.5 w-3.5" /> {ev.venue} · </>}
                For {ev.everyone ? "everyone" : (ev.courses || []).join(", ")}
              </p>
              {ev.description && <p className="mt-1 line-clamp-2 text-sm text-gray-500">{ev.description}</p>}
            </div>
            <button
              onClick={() => cancel(ev)}
              disabled={busyId === ev.id}
              className="flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              {busyId === ev.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarX className="h-4 w-4" />}
              Cancel
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
