import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound,permanentRedirect,redirect } from 'next/navigation';
import { getPublicOffer,movedStoreAddress } from '@/domains/store/service';
import StoreOffer from '@/components/store/StoreOffer';
import StoreVisit from '@/components/store/StoreVisit';
import { offerStructuredData } from '@/domains/store/seo';
import { formatPrice } from '@/domains/store/types';
import { offerKindLabel } from '@/domains/store/offers';
import { SITE_URL } from '@/lib/env';
export const dynamic='force-dynamic';
const readOffer=cache(getPublicOffer);
type Props={params:Promise<{slug:string;itemId:string}>};
async function missing(slug:string,itemId:string):Promise<never>{const moved=await movedStoreAddress(slug.toLowerCase());if(moved)redirect(`/s/${moved}/o/${itemId.toLowerCase()}`);notFound();}
function canonicalPath(slug:string,itemId:string){return `/s/${slug.toLowerCase()}/o/${itemId.toLowerCase()}`;}
export async function generateMetadata({params}:Props):Promise<Metadata> {
  const {slug,itemId}=await params;if(slug!==slug.toLowerCase()||itemId!==itemId.toLowerCase())permanentRedirect(canonicalPath(slug,itemId));
  const result=await readOffer(slug,itemId);if(!result)return missing(slug,itemId);
  const {store,item}=result;const doc=store.document;
  const price=item.offer?formatPrice(item.offer.price,item.offer.currency):'';
  const title=`${item.title} · ${doc.displayName}`;
  const description=(item.description||item.offer?.details||`${offerKindLabel(item)} by ${doc.displayName}${price?` · ${price}`:''}.`).slice(0,180);
  const path=canonicalPath(slug,itemId);const image=`/og${path}?v=${encodeURIComponent(store.publishedAt)}`;
  return {title,description,alternates:{canonical:path},robots:{index:store.indexable,follow:true},openGraph:{type:'website',title,description,url:path,images:[{url:image,width:1200,height:630,alt:item.title}]},twitter:{card:'summary_large_image',title,description,images:[image]}};
}
export default async function Page({params}:Props) {
  const {slug,itemId}=await params;if(slug!==slug.toLowerCase()||itemId!==itemId.toLowerCase())permanentRedirect(canonicalPath(slug,itemId));
  const result=await readOffer(slug,itemId);if(!result)return missing(slug,itemId);
  const {store,item}=result;
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(offerStructuredData(store,item,SITE_URL)).replace(/</g,'\\u003c')}}/><main><StoreOffer document={store.document} slug={store.slug} item={item}/></main><StoreVisit slug={store.slug}/></>;
}
