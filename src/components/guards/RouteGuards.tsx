"use client";

/** Public and protected routes share one workspace; setup is handled inside the dashboard. */

import React from "react";
import { Navigate } from "@/lib/router";
import { useUser } from "../../context/UserContext";
import { Role } from "../../api/types";
import { getDashboardRoute } from "../../utils/roleRoutes";
import VoxlaeLoader from "../common/VoxlaeLoader";

const Loading = () => (
  <VoxlaeLoader variant="page" fullscreen label="Loading Voxlae" />
);

/** Signed-in visitors go directly to their workspace. */
export const PublicOnlyRoute: React.FC<{ children: React.ReactNode; showWhileLoading?: boolean }> = ({
  children,
  showWhileLoading = false,
}) => {
  const { user, isAuthenticated, activeRole, isAuthLoading } =
    useUser();

  // Public marketing content can render during hydration so crawlers receive real HTML.
  if (isAuthLoading) return showWhileLoading ? <>{children}</> : <Loading />;

  if (isAuthenticated) {
    // Role setup itself is handled in-app by RoleSetupGate, not by routing.
    return (
      <Navigate
        to={getDashboardRoute(activeRole, user?.freelancerSlug)}
        replace
      />
    );
  }
  return <>{children}</>;
};

/** Accessible only when authenticated with a role selected. */
export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { isAuthenticated, isAuthLoading } = useUser();
  if (isAuthLoading) return <Loading />;
  if (!isAuthenticated) return <Navigate to="/signin" replace />;
  return <>{children}</>;
};

/** Compatibility for callers retained during the single-workspace transition. */
export const RoleSelectionRoute = ProtectedRoute;

/** Accessible only when authenticated AND holding one of `allowedRoles`. */
export const RoleProtectedRoute: React.FC<{
  children: React.ReactNode;
  allowedRoles: Role[];
}> = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, activeRole, isAuthLoading } =
    useUser();
  if (isAuthLoading) return <Loading />;
  if (!isAuthenticated) return <Navigate to="/signin" replace />;
  if (!activeRole || !allowedRoles.includes(activeRole)) {
    return (
      <Navigate
        to={getDashboardRoute(activeRole, user?.freelancerSlug)}
        replace
      />
    );
  }
  return <>{children}</>;
};
