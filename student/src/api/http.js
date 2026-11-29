import axios from "axios";

// Production builds always talk to the Render backend; dev uses the Vite /api proxy.
export const API_BASE_URL = import.meta.env.PROD
  ? "https://iit-ropar-calendar-458h.onrender.com/api"
  : import.meta.env.VITE_API_URL || "/api";

export const http = axios.create({ baseURL: API_BASE_URL });

// Attach the login token to every request
http.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Return only the data; if the token is expired, go back to login
http.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401 && window.location.pathname !== "/login") {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);