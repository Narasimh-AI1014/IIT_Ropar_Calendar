import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import StudentLayout from "../layouts/StudentLayout";
import Login from "../pages/auth/Login";
import Today from "../pages/student/Today";
import Timetable from "../pages/student/Timetable";
import Campus from "../pages/student/Campus";
import Preferences from "../pages/student/Preferences";
import Sync from "../pages/student/Sync";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<StudentLayout />}>
          <Route path="/" element={<Today />} />
          <Route path="/week" element={<Timetable />} />
          <Route path="/campus" element={<Campus />} />
          <Route path="/preferences" element={<Preferences />} />
          <Route path="/sync" element={<Sync />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}