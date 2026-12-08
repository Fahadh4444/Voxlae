import MarketingPage, { marketingMetadata } from '@/components/marketing/MarketingPage';

export const metadata = marketingMetadata('link-in-bio-store');

export default function Page() {
  return <MarketingPage path="link-in-bio-store" />;
}
