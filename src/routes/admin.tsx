import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/shell";
import { isAdminAuthed } from "@/lib/admin/session";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const login = path === "/admin/login";
  const [ready, setReady] = useState(login);

  useEffect(() => {
    if (login) {
      setReady(true);
      return;
    }
    if (!isAdminAuthed()) {
      navigate({ to: "/admin/login" });
      return;
    }
    setReady(true);
  }, [login, navigate]);

  if (login) return <Outlet />;
  if (!ready) return null;
  return (
    <AdminShell>
      <Outlet />
    </AdminShell>
  );
}
