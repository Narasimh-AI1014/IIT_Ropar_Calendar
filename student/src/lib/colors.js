import { BookOpen, CalendarDays, CalendarOff, ClipboardList, Mic, PartyPopper, Repeat, Sun, BellRing, CalendarCheck } from "lucide-react";

// Each course gets a stable hue, used for its blocks on the timetable.
const HUES = [217, 160, 265, 28, 190, 340, 95, 45, 300, 0];
export const hueFor = (courses, id) => HUES[Math.max(0, courses.findIndex((c) => c.id === id)) % HUES.length];

// One colour per kind of item, shared with the faculty and admin apps (--cat-* tokens).
export const CATEGORY = {
  QUIZ: { label: "Quiz", cat: "cat-QUIZ", color: "var(--cat-quiz)", icon: CalendarCheck },
  EXAM: { label: "Exam", cat: "cat-EXAM", color: "var(--cat-exam)", icon: ClipboardList },
  FEST: { label: "Fest", cat: "cat-FEST", color: "var(--cat-event)", icon: PartyPopper },
  EVENT: { label: "Event", cat: "cat-EVENT", color: "var(--cat-event)", icon: CalendarDays },
  TALK: { label: "Talk / seminar", cat: "cat-TALK", color: "var(--cat-talk)", icon: Mic },
  LECTURE_ALTERATION: { label: "Class change", cat: "cat-CLASS_CHANGE", color: "var(--cat-change)", icon: BellRing },
  CLASS_CHANGE: { label: "Class change", cat: "cat-CLASS_CHANGE", color: "var(--cat-change)", icon: BellRing },
  ACADEMIC: { label: "Academic", cat: "cat-ACADEMIC", color: "var(--cat-academic)", icon: BookOpen },
  HOLIDAY: { label: "Vacation", cat: "cat-HOLIDAY", color: "var(--cat-holiday)", icon: Sun },
  NOCLASS: { label: "No class", cat: "cat-NOCLASS", color: "var(--cat-noclass)", icon: CalendarOff },
  SWAP: { label: "Timetable change", cat: "cat-SWAP", color: "var(--cat-swap)", icon: Repeat },
};
export const catOf = (c) => CATEGORY[c] || { label: c || "Other", cat: "chip-plain", color: "#64748b", icon: CalendarDays };

// The campus-calendar categories shown as filters on the Campus page.
export const CAMPUS_KEYS = ["ACADEMIC", "EXAM", "HOLIDAY", "NOCLASS", "SWAP", "FEST", "TALK"];
