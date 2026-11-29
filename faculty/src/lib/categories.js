import { BellRing, CalendarCheck, Megaphone } from "lucide-react";

// Post types a faculty member can create. `cat` maps to the shared colour classes (cat-*).
export const POST_TYPES = {
  QUIZ: { label: "Quiz or test", short: "Quiz", hint: "For students of the courses you choose.", icon: CalendarCheck, cat: "cat-QUIZ", color: "var(--cat-quiz)" },
  CLASS_CHANGE: { label: "Class change", short: "Class change", hint: "Extra class, moved class or cancelled class.", icon: BellRing, cat: "cat-CLASS_CHANGE", color: "var(--cat-change)" },
  EVENT: { label: "Announcement", short: "Announcement", hint: "Talks, conferences, notices. Usually for everyone.", icon: Megaphone, cat: "cat-TALK", color: "var(--cat-talk)" },
};

// Older records may still use LECTURE_ALTERATION for class changes.
export const normalizeCategory = (c) => (c === "LECTURE_ALTERATION" ? "CLASS_CHANGE" : c);
export const typeOf = (c) => POST_TYPES[normalizeCategory(c)] || { label: c, short: c, icon: Megaphone, cat: "", color: "var(--muted)" };

export const timeRange = (e) => (e.start ? `${e.start}${e.end ? ` – ${e.end}` : ""}` : "All day");
export const sortKey = (e) => `${e.date}${e.start || ""}`;
