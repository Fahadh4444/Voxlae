"use client";

import { Suspense } from "react";
import VoxlaeLoader from "@/components/common/VoxlaeLoader";

import AutomationsPage from "@/views/AutomationsPage";
import { RoleGuard } from "@/components/guards";
import { Role } from "@/api/types";
import DashboardLayout from "@/components/layout/DashboardLayout";

export default function Page() {
  return (
    <RoleGuard requiredRole={Role.INFLUENCER}><DashboardLayout><Suspense fallback={<VoxlaeLoader variant="page" fullscreen label="Loading Voxlae" />}><AutomationsPage /></Suspense></DashboardLayout></RoleGuard>
  );
}
