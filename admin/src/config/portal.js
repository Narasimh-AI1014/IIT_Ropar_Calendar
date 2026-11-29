import { CalendarPlus, LayoutDashboard, Landmark, ShieldCheck, Upload } from "lucide-react";

const env = import.meta.env;

// Everything that differs between the portals lives here; the shell, login and
// design system are shared by the student, faculty and admin apps.
export const PORTAL = {
  key: "admin",
  name: "Admin Portal",
  role: "Administrator",
  workspace: "Administration",

  nav: [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/campus", label: "Campus calendar", icon: Landmark },
    { to: "/import", label: "Import data", icon: Upload },
    { to: "/events/new", label: "Create event", icon: CalendarPlus },
  ],
  topAction: { to: "/events/new", label: "New event", icon: CalendarPlus },

  otherPortals: [
    { label: "Student", href: env.VITE_STUDENT_PORTAL_URL || (env.PROD ? "https://iit-ropar-calendar-nbs1.vercel.app" : "http://localhost:5173") },
    { label: "Faculty", href: env.VITE_FACULTY_PORTAL_URL || (env.PROD ? "https://iit-ropar-calendar-66kb.vercel.app" : "http://localhost:5176") },
  ],

  login: {
    icon: ShieldCheck,
    lead: "Publish the institute calendar, import timetables and exam schedules, and send events to exactly the right students.",
    cardTitle: "Administrator sign in",
    cardText: "Sign in to manage calendars, imports and campus events.",
    notes: ["Only accounts registered as admin can open this portal."],
  },
};
