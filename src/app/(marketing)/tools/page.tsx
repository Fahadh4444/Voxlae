import type { Metadata } from 'next';
import MainLayout from '@/components/layout/MainLayout';
import ToolsHub from '@/components/marketing/ToolsHub';

export const metadata: Metadata = {title:'Changeable Links, Caption & Engagement Tools',description:'Make a free short link you can change after printing its QR code. Explore Voxlae’s caption and engagement tools, included in the creator workspace.',alternates:{canonical:'/tools'},openGraph:{title:'More tools for your Voxlae workspace',description:'A little help. A lot more creating.',url:'/tools'}};

export default function Page() { return <MainLayout className="vx-public-resource-layout"><ToolsHub /></MainLayout>; }
