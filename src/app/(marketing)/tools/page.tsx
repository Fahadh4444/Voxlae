import type { Metadata } from 'next';
import MainLayout from '@/components/layout/MainLayout';
import ToolsHub from '@/components/marketing/ToolsHub';

export const metadata: Metadata = {title:'Caption & Engagement Tools',description:'Explore Voxlae’s caption and engagement tools, included in the creator workspace. Find the words and understand the numbers behind your next post.',alternates:{canonical:'/tools'},openGraph:{title:'More tools for your Voxlae workspace',description:'A little help. A lot more creating.',url:'/tools'}};

export default function Page() { return <MainLayout className="vx-public-resource-layout"><ToolsHub /></MainLayout>; }
