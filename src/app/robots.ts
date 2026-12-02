import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";

/** Let crawlers see noindex on auth/app pages. robots.txt is not an access control. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/og/"],
      disallow: [
        "/api/",
        "/s/*/go/",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
