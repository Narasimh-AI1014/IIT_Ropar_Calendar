import { Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { PORTAL } from "../config/portal";
import AppShell from "../components/Shell";

export default function FacultyLayout() {
  const { user, logout } = useAuth();
  return (
    <AppShell portal={PORTAL} user={user} onLogout={logout}>
      <Outlet />
    </AppShell>
  );
}
