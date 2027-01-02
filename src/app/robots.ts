import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://www.nivaarmarketplace.in"
  ).replace(/\/+$/, "");

  if (isDemo) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/listings/", "/terms", "/privacy", "/verify"],
      disallow: ["/admin", "/dashboard", "/messages", "/sell", "/api/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
