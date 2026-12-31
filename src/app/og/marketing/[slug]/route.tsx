import { ImageResponse } from 'next/og';
import { MARKETING_PAGES } from '@/content/marketing';

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tools = {
    'tools/comment-keyword-generator': {heading:'Write your next “comment for the link” caption.',eyebrow:'CREATOR TOOL'},
    'tools/changeable-links': {heading:'A short link you can change after you print it.',eyebrow:'FREE TOOL'},
    'tools/engagement-rate-calculator': {heading:'Calculate engagement for one post.',eyebrow:'CREATOR TOOL'},
  };
  const entry = Object.entries({...MARKETING_PAGES,...tools}).find(([path]) => path.replaceAll('/', '--') === slug || (path.startsWith('tools/') && path.slice(6)===slug));
  if (!entry) return new Response('Page not found', { status: 404 });
  const [path, page] = entry;
  return new ImageResponse(<div style={{display:'flex',flexDirection:'column',justifyContent:'space-between',width:'100%',height:'100%',padding:72,background:'#faf8f3',color:'#284639',fontFamily:'sans-serif'}}>
    <div style={{display:'flex',justifyContent:'space-between',fontSize:28}}><span>Voxlae</span><span>{page.eyebrow}</span></div>
    <div style={{fontSize:62,fontWeight:700,lineHeight:1.15,letterSpacing:-2}}>{page.heading}</div>
    <div style={{display:'flex',fontSize:24,color:'#52645e'}}>voxlae.com/{path}</div>
  </div>,{width:1200,height:630,headers:{'cache-control':'public, max-age=3600, s-maxage=86400','X-Robots-Tag':'noindex'}});
}
