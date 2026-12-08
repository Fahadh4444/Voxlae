import type { Metadata } from 'next';
import MainLayout from '@/components/layout/MainLayout';
import ToolScreen from '@/components/marketing/ToolScreen';

export const metadata: Metadata = {
  title: { absolute: 'Instagram Comment Keyword Caption Generator | Voxlae' },
  description: 'Explore the comment-keyword caption tool in the Voxlae subscription. Choose your resource, keyword and style inside your creator workspace.',
  alternates: { canonical: '/tools/comment-keyword-generator' },
  openGraph: { title: 'Comment Keyword Caption Generator', description: 'Plan the caption for your next creator workflow.', url: '/tools/comment-keyword-generator', images:[{url:'/og/marketing/comment-keyword-generator',width:1200,height:630}] },
  twitter: {card:'summary_large_image',title:'Comment Keyword Caption Generator',images:['/og/marketing/comment-keyword-generator']},
};

export default function Page() { return <MainLayout className="vx-public-resource-layout"><ToolScreen slug="comment-keyword-generator" /></MainLayout>; }
