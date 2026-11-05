import { NavLink, Outlet } from "react-router-dom";
import { CalendarCheck, CalendarDays, Landmark, SlidersHorizontal, RefreshCw, LogOut, AlertTriangle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useStudentData } from "../context/StudentDataContext";

const NAV = [
  { to: "/", label: "Today", icon: CalendarCheck, end: true },
  { to: "/week", label: "Week", icon: CalendarDays },
  { to: "/campus", label: "Campus", icon: Landmark },
  { to: "/preferences", label: "Courses", icon: SlidersHorizontal },
  { to: "/sync", label: "Sync", icon: RefreshCw },
];

const initials = (name = "") =>
  name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

function Skeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-44 rounded-2xl bg-gray-200" />
      <div className="h-72 rounded-2xl bg-gray-200" />
    </div>
  );
}

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const { isLoading, isError } = useStudentData();

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-20 border-b bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 text-white">
              <CalendarDays className="h-5 w-5" />
            </div>
            <p className="font-display text-lg font-bold leading-none tracking-tight text-ink">
              Academic Calendar <span className="ml-1 font-sans text-sm font-normal text-gray-500">IIT Ropar</span>
            </p>
          </div>

          <nav className="hidden items-center gap-1 sm:flex">
            {NAV.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    isActive ? "bg-ink text-white" : "text-gray-600 hover:bg-gray-100 hover:text-ink"
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-ink text-sm font-semibold text-white" title={user?.name}>
              {initials(user?.name)}
            </div>
            <button onClick={logout} title="Log out" aria-label="Log out" className="rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-ink">
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 sm:pb-10">
        {isLoading ? (
          <Skeleton />
        ) : isError ? (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            <AlertTriangle className="h-5 w-5" /> Could not load your data. Please refresh or try again later.
          </div>
        ) : (
          <Outlet />
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t bg-white sm:hidden">
        <div className="grid grid-cols-5">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${isActive ? "text-brand-600" : "text-gray-400"}`
              }
            >
              <Icon className="h-5 w-5" /> {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}