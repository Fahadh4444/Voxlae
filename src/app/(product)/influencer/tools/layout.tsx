import type { Metadata } from 'next';
import { RoleGuard } from '@/components/guards';
import { Role } from '@/api/types';
import DashboardLayout from '@/components/layout/DashboardLayout';

export const metadata: Metadata = {title:'More tools',robots:{index:false,follow:true}};

export default function Layout({children}:{children:React.ReactNode}) {
  return <RoleGuard requiredRole={Role.INFLUENCER}><DashboardLayout>{children}</DashboardLayout></RoleGuard>;
}
