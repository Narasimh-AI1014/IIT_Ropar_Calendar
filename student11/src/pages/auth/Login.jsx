import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { CalendarDays, BellRing, RefreshCw, ShieldCheck, ClipboardList, MapPin, Loader2, AlertTriangle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const FEATURES = [
  { icon: RefreshCw, text: "One-time sync, always up to date" },
  { icon: BellRing, text: "Alerts for new quizzes and events" },
  { icon: ShieldCheck, text: "Only your own timetable, nothing else" },
];

export default function Login() {
  const { user, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleSuccess = async (response) => {
    setError("");
    setBusy(true);
    try {
      await loginWithGoogle(response.credential);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-8 text-white sm:p-12">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-brand-400/30 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-white/15 backdrop-blur">
            <CalendarDays className="h-6 w-6" />
          </div>
          <div className="leading-tight">
            <p className="text-xs font-semibold tracking-widest text-brand-200">IIT ROPAR</p>
            <p className="text-lg font-bold">Academic Calendar</p>
          </div>
        </div>

        <div className="relative my-10 lg:my-0">
          <h1 className="max-w-md text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
            Your whole semester, in your calendar.
          </h1>
          <p className="mt-4 max-w-md text-brand-100">
            Classes, quizzes and campus events, matched to your courses and added to Google Calendar automatically.
          </p>
          <ul className="mt-8 space-y-3">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-brand-100">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/15">
                  <Icon className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative hidden h-56 lg:block">
          <div className="float-slow absolute left-0 top-0 w-72 rounded-2xl bg-white p-4 text-gray-900 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600">
                <CalendarDays className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">Advanced Algorithms</p>
                <p className="flex items-center gap-1 text-xs text-gray-500">
                  09:00 - 10:00 <MapPin className="ml-1 h-3 w-3" /> L-101
                </p>
              </div>
            </div>
          </div>
          <div className="float-slower absolute left-24 top-24 w-80 rounded-2xl bg-white p-4 text-gray-900 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600">
                <ClipboardList className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold">New quiz added</p>
                <p className="text-xs text-gray-500">CS Quiz 1 - Thu 11:00</p>
              </div>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                Just now
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center bg-white p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-bold text-gray-900">Welcome back</h2>
          <p className="mt-2 text-sm text-gray-500">
            Sign in with your university Google account to see your timetable.
          </p>

          <div className="mt-8 flex min-h-[44px] justify-center">
            {busy ? (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Loader2 className="h-5 w-5 animate-spin" /> Signing you in...
              </div>
            ) : (
              <GoogleLogin
                onSuccess={handleSuccess}
                onError={() => setError("Google sign-in failed. Please try again.")}
                theme="outline"
                size="large"
                text="continue_with"
                shape="rectangular"
                width="320"
              />
            )}
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
            </div>
          )}

          <div className="mt-6 rounded-xl bg-brand-50 p-4 text-xs leading-relaxed text-brand-700">
            Use your <span className="font-semibold">@iitrpr.ac.in</span> account. We only create a separate calendar
            called <span className="font-semibold">University Timetable</span> and never touch your other calendars.
          </div>

          <p className="mt-8 text-center text-xs text-gray-400">IIT Ropar - Academic Calendar</p>
        </div>
      </div>
    </div>
  );
}