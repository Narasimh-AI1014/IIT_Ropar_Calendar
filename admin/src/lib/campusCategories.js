import { BookOpen, CalendarOff, ClipboardList, Mic, PartyPopper, Repeat, Sun } from "lucide-react";

// Campus calendar categories. Colours come from the shared --cat-* tokens, so
// students see the same colour for the same kind of date.
export const CAMPUS_CATEGORIES = {
  ACADEMIC: { label: "Academic", option: "Academic", cat: "cat-ACADEMIC", color: "var(--cat-academic)", icon: BookOpen },
  EXAM: { label: "Exams", option: "Exams", cat: "cat-EXAM", color: "var(--cat-exam)", icon: ClipboardList },
  HOLIDAY: { label: "Vacation or holiday", option: "Vacation or holiday", cat: "cat-HOLIDAY", color: "var(--cat-holiday)", icon: Sun },
  NOCLASS: { label: "No class day", option: "No class day", cat: "cat-NOCLASS", color: "var(--cat-noclass)", icon: CalendarOff },
  SWAP: { label: "Timetable swap", option: "Follows another weekday timetable", cat: "cat-SWAP", color: "var(--cat-swap)", icon: Repeat },
  FEST: { label: "Fest", option: "Fest", cat: "cat-FEST", color: "var(--cat-event)", icon: PartyPopper },
  TALK: { label: "Talk", option: "Talk", cat: "cat-TALK", color: "var(--cat-talk)", icon: Mic },
};

export const campusCat = (k) => CAMPUS_CATEGORIES[k] || { label: k, option: k, cat: "chip-plain", color: "#64748b", icon: BookOpen };
