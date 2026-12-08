"use client";
import AdminActivationPage from '@/views/AdminActivationPage';
import { AdminGuard } from '@/components/guards';
import DashboardLayout from '@/components/layout/DashboardLayout';
export default function Page() { return <AdminGuard><DashboardLayout><AdminActivationPage/></DashboardLayout></AdminGuard>; }
