"use client";
import AdminLinksPage from '@/views/AdminLinksPage';
import { AdminGuard } from '@/components/guards';
import DashboardLayout from '@/components/layout/DashboardLayout';
export default function Page() { return <AdminGuard><DashboardLayout><AdminLinksPage/></DashboardLayout></AdminGuard>; }
