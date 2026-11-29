import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import FacultyLayout from "../layouts/FacultyLayout";
import Login from "../pages/Login";
import CreateEvent from "../pages/CreateEvent";
import MyEvents from "../pages/MyEvents";
import Dashboard from "../pages/Dashboard";
import Courses from "../pages/Courses";

function ProtectedRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<FacultyLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/events/new" element={<CreateEvent />} />
          <Route path="/events" element={<MyEvents />} />
          <Route path="/courses" element={<Courses />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}