import { CalendarCheck, CalendarDays, GraduationCap, Landmark, RefreshCw, SlidersHorizontal } from "lucide-react";

const env = import.meta.env;

// Student portal settings. The shell, login and design system are shared with
// the faculty and admin apps; data-role="student" gives the emerald accent.
export const PORTAL = {
  key: "student",
  name: "Student Portal",
  role: "Student",
  workspace: "Student",
  bottomNav: true,

  nav: [
    { to: "/", label: "Today", icon: CalendarCheck, end: true },
    { to: "/week", label: "My week", short: "Week", icon: CalendarDays },
    { to: "/campus", label: "Campus calendar", short: "Campus", icon: Landmark },
    { to: "/preferences", label: "Courses & preferences", short: "Courses", icon: SlidersHorizontal },
    { to: "/sync", label: "Google Calendar sync", short: "Sync", icon: RefreshCw },
  ],

  otherPortals: [
    { label: "Faculty", href: env.VITE_FACULTY_PORTAL_URL || (env.PROD ? "https://iit-ropar-calendar-66kb.vercel.app" : "http://localhost:5176") },
    { label: "Admin", href: env.VITE_ADMIN_PORTAL_URL || (env.PROD ? "https://iit-ropar-calendar.vercel.app" : "http://localhost:5175") },
  ],

  login: {
    icon: GraduationCap,
    lead: "Your classes, quizzes, exams and campus events, organised around the courses you actually take.",
    cardTitle: "Student sign in",
    cardText: "Sign in to open your personal academic calendar.",
    notes: ["We create a separate “University Timetable” calendar and never modify your other calendars."],
  },
};
