import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound,permanentRedirect,redirect } from 'next/navigation';
import { getPublicStore,movedStoreAddress } from '@/domains/store/service';
import StoreFront from '@/components/store/StoreFront';
import StoreVisit from '@/components/store/StoreVisit';
import { storeStructuredData } from '@/domains/store/seo';
import { SITE_URL } from '@/lib/env';
export const dynamic='force-dynamic';
const readStore=cache(getPublicStore);
// A Store that changed its address: send old links to the new one (temporary, since the old name is released later).
async function missing(slug:string):Promise<never>{const moved=await movedStoreAddress(slug);if(moved)redirect(`/s/${moved}`);notFound();}
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata> {
  const {slug}=await params;if(slug!==slug.toLowerCase())permanentRedirect(`/s/${slug.toLowerCase()}`);
  const store=await readStore(slug);
  if(!store)return missing(slug);
  const doc=store.document;const title=doc.settings.title||`${doc.displayName} · Store`;const description=doc.settings.description||doc.bio||`Explore ${doc.displayName}’s links and recommendations.`;
  const image=`/og/s/${store.slug}?v=${encodeURIComponent(store.publishedAt)}`;
  return {title,description,alternates:{canonical:`/s/${store.slug}`},robots:{index:store.indexable,follow:true},openGraph:{type:'profile',title,description,url:`/s/${store.slug}`,images:[{url:image,width:1200,height:630,alt:doc.displayName}]},twitter:{card:'summary_large_image',title,description,images:[image]}};
}
export default async function Page({params}:Props) {
  const {slug}=await params;if(slug!==slug.toLowerCase())permanentRedirect(`/s/${slug.toLowerCase()}`);
  const store=await readStore(slug);if(!store)return missing(slug);
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(storeStructuredData(store,SITE_URL)).replace(/</g,'\\u003c')}}/><main><StoreFront document={store.document} slug={store.slug}/></main><StoreVisit slug={store.slug}/></>;
}
