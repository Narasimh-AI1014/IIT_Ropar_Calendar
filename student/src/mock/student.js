export const mockCourses = [
  { id: 1, code: "CS501", name: "Advanced Algorithms", type: "CORE" },
  { id: 2, code: "CS502", name: "Operating Systems", type: "CORE" },
  { id: 3, code: "CS503", name: "Database Systems", type: "CORE" },
  { id: 4, code: "CS504", name: "Computer Networks", type: "CORE" },
  { id: 5, code: "CS601", name: "Artificial Intelligence", type: "ELECTIVE" },
  { id: 6, code: "CS602", name: "Machine Learning", type: "ELECTIVE" },
  { id: 7, code: "CS603", name: "Cloud Computing", type: "ELECTIVE" },
];

export const mockSlots = [
  { courseId: 1, day: 1, start: "09:00", end: "10:00", room: "L-101" },
  { courseId: 2, day: 1, start: "11:00", end: "12:00", room: "L-102" },
  { courseId: 3, day: 2, start: "10:00", end: "11:00", room: "L-103" },
  { courseId: 4, day: 3, start: "09:00", end: "10:00", room: "L-104" },
  { courseId: 1, day: 4, start: "09:00", end: "10:00", room: "L-101" },
  { courseId: 5, day: 2, start: "14:00", end: "15:30", room: "L-201" },
  { courseId: 6, day: 4, start: "14:00", end: "15:30", room: "L-202" },
  { courseId: 7, day: 5, start: "11:00", end: "12:30", room: "L-203" },
];

export const mockEvents = [
  { id: 1, title: "Cultural Fest", date: "2026-10-29", start: "10:00", end: "18:00", venue: "Main Ground", category: "FEST" },
  { id: 2, title: "CS Quiz 1", date: "2026-10-22", start: "11:00", end: "12:00", venue: "L-102", category: "QUIZ" },
];