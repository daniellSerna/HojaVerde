import { PropsWithChildren, useEffect } from "react";
import { router } from "expo-router";
import type { Staff } from "@hojaverde/contracts";
import { useSession } from "./SessionContext";

type Role = Staff["role"];

function homeForRole(role: Role) {
  if (role === "waiter") return "/(waiter)/tables" as const;
  if (role === "cook") return "/(kitchen)/board" as const;
  return "/admin" as const;
}

export function RouteGate({
  allowedRole,
  children,
}: PropsWithChildren<{ allowedRole: Role }>) {
  const { session } = useSession();
  const authorized = session?.user.role === allowedRole;

  useEffect(() => {
    if (!session) router.replace("/(auth)/login");
    else if (!authorized) router.replace(homeForRole(session.user.role));
  }, [authorized, session]);

  return authorized ? children : null;
}
