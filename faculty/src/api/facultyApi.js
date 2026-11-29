import { http } from "./http";

// All calls go to the real backend. Who you are comes from the login token.
export const facultyApi = {
  // Courses you may post to, each with how many students have it
  getMyCourses: () => http.get("/faculty/courses"),

  // Posts you made
  getMyEvents: () => http.get("/faculty/events"),

  // Posts a quiz, class change or announcement. Returns { id, reached }.
  createEvent: (payload) => http.post("/faculty/events", payload),

  // Changes one of your posts
  updateEvent: (id, payload) => http.put(`/faculty/events/${id}`, payload),

  // Cancels a post. It is removed from students' calendars.
  cancelEvent: (id) => http.delete(`/faculty/events/${id}`),
};
