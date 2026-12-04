import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/creators";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${siteUrl()}/`, priority: 1 }];
}
