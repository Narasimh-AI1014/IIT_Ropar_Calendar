import { Outlet } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useStudentData } from "../context/StudentDataContext";
import { PORTAL } from "../config/portal";
import AppShell from "../components/Shell";
import { Alert, Button, SkeletonPage } from "../components/ui";

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const { isLoading, isError } = useStudentData();

  return (
    <AppShell portal={PORTAL} user={user} onLogout={logout}>
      {isLoading ? (
        <SkeletonPage />
      ) : isError ? (
        <Alert action={<Button variant="secondary" size="sm" icon={RefreshCw} iconClass="i-spin" onClick={() => window.location.reload()}>Refresh</Button>}>
          Could not load your data. Please refresh or try again later.
        </Alert>
      ) : (
        <Outlet />
      )}
    </AppShell>
  );
}
