"use client";

import { Navigate, Outlet, useLocation } from "react-router-dom";
import { AppShell } from "@/components/shell/app-shell";
import { RealtimeProvider } from "@/components/realtime-provider";
import { PageLoader } from "@/components/ui/feedback";
import { ErrorScreen } from "@/components/error-screen";
import { homeFor, type Role } from "@/lib/auth/jwt";
import { useSession } from "@/lib/session";

/** Accès par préfixe de route (l'admin a toujours accès) : reprend les anciennes règles du middleware. */
const RULES: { prefix: string; roles: Role[] }[] = [
  { prefix: "/dashboard/users", roles: ["admin"] },
  { prefix: "/dashboard/settings", roles: ["admin"] },
  { prefix: "/dashboard/features", roles: ["admin"] },
  { prefix: "/dashboard/surveillance-ia", roles: ["admin"] },
  { prefix: "/dashboard/monitoring", roles: ["admin"] },
  { prefix: "/dashboard/apps", roles: ["admin"] },
  { prefix: "/dashboard", roles: ["admin", "teacher"] },
  { prefix: "/student", roles: ["admin", "student"] },
];

export default function AppLayout() {
  const { pathname, search } = useLocation();
  const { loading, error, user, school, disabled, reload } = useSession();

  if (loading) return <PageLoader />;
  if (error && !user) return <ErrorScreen reset={() => void reload()} />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
  if (user.must_change_password) return <Navigate to="/change-password" replace />;

  const rule = RULES.find((r) => pathname === r.prefix || pathname.startsWith(r.prefix + "/"));
  if (rule && user.role !== "admin" && !rule.roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;

  const shellUser = {
    id: user.id,
    full_name: user.full_name,
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    username: user.username,
    role: user.role,
    avatar_url: user.avatar_url,
  };
  return (
    <RealtimeProvider user={{ id: user.id, name: user.full_name, role: user.role }}>
      <AppShell user={shellUser} school={school} disabled={disabled}>
        <Outlet />
      </AppShell>
    </RealtimeProvider>
  );
}
