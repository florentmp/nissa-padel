import type { Metadata } from "next";
import { PublicPage } from "@/components/media/public-page";

export const metadata: Metadata = { title: "Actualités" };

export default function Page() {
  return <PublicPage eyebrow="Actualités" title="Actualités" description="Les nouvelles du club." heroSlot="news.hero" galleries={[{ name: "actualites", title: "En images" }]} />;
}
