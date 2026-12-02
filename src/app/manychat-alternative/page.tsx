import MarketingPage, { marketingMetadata } from '@/components/marketing/MarketingPage';

export const metadata = marketingMetadata('manychat-alternative');

export default function Page() {
  return <MarketingPage path="manychat-alternative" />;
}
