import type { Metadata } from 'next';
import MainLayout from '@/components/layout/MainLayout';
import ToolScreen from '@/components/marketing/ToolScreen';

export const metadata:Metadata={title:{absolute:'Instagram Engagement Rate Calculator | Voxlae'},description:'Explore the engagement calculator in the Voxlae subscription. Understand a post’s likes and comments with a follower-based rate and visible formula.',alternates:{canonical:'/tools/engagement-rate-calculator'},openGraph:{title:'Engagement Rate Calculator',description:'A simple follower-based estimate with a visible formula.',url:'/tools/engagement-rate-calculator',images:[{url:'/og/marketing/engagement-rate-calculator',width:1200,height:630}]},twitter:{card:'summary_large_image',title:'Engagement Rate Calculator',images:['/og/marketing/engagement-rate-calculator']}};

export default function Page() { return <MainLayout className="vx-public-resource-layout"><ToolScreen slug="engagement-rate-calculator" /></MainLayout>; }
