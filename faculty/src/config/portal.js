import { BookOpen, CalendarPlus, GraduationCap, LayoutDashboard, ListChecks } from "lucide-react";

const env = import.meta.env;

// Everything that differs between the portals lives here; the shell, login and
// design system are shared by the student, faculty and admin apps.
export const PORTAL = {
  key: "faculty",
  name: "Faculty Portal",
  role: "Faculty",
  workspace: "Faculty workspace",

  nav: [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/courses", label: "My courses", icon: BookOpen },
    { to: "/events/new", label: "Create post", icon: CalendarPlus },
    { to: "/events", label: "My posts", icon: ListChecks, end: true },
  ],
  topAction: { to: "/events/new", label: "New post", icon: CalendarPlus },

  otherPortals: [
    { label: "Student", href: env.VITE_STUDENT_PORTAL_URL || (env.PROD ? "https://iit-ropar-calendar-nbs1.vercel.app" : "http://localhost:5173") },
    { label: "Admin", href: env.VITE_ADMIN_PORTAL_URL || (env.PROD ? "https://iit-ropar-calendar.vercel.app" : "http://localhost:5175") },
  ],

  login: {
    icon: GraduationCap,
    lead: "Schedule quizzes, change classes and share announcements. Each post lands on exactly the right students' calendars.",
    cardTitle: "Faculty sign in",
    cardText: "Sign in to manage your courses and posts.",
    notes: ["Only accounts registered as faculty can open this portal."],
  },
};
