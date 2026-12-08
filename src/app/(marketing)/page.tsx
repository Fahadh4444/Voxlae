import type { Metadata } from "next";
import Home from "@/views/Home";
import MainLayout from "@/components/layout/MainLayout";
import { SITE_URL } from "@/lib/env";
import { LANDING_DESCRIPTION, LANDING_TITLE } from "@/content/landing";

export const metadata: Metadata = {
  title: { absolute: LANDING_TITLE },
  description: LANDING_DESCRIPTION,
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, googleBot: { "max-image-preview": "large" } },
  openGraph: {
    type: "website",
    siteName: "Voxlae",
    url: "/",
    title: LANDING_TITLE,
    description: LANDING_DESCRIPTION,
    images: [{ url: "/og/default", width: 1200, height: 630, alt: "Voxlae — Your influence. Your own business." }],
  },
  twitter: {
    card: "summary_large_image",
    title: LANDING_TITLE,
    description: LANDING_DESCRIPTION,
    images: ["/og/default"],
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "Voxlae", url: SITE_URL, logo: `${SITE_URL}/logo.png` },
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: "Voxlae", url: SITE_URL, inLanguage: "en", publisher: { "@id": `${SITE_URL}/#organization` } },
    { "@type": "WebPage", "@id": `${SITE_URL}/#webpage`, url: SITE_URL, name: LANDING_TITLE, description: LANDING_DESCRIPTION, inLanguage: "en", isPartOf: { "@id": `${SITE_URL}/#website` } },
  ],
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <MainLayout><Home /></MainLayout>
    </>
  );
}
