import type { Metadata } from "next";
import { PublicPage } from "@/components/media/public-page";

export const metadata: Metadata = { title: "Coaching" };

export default function Page() {
  return <PublicPage eyebrow="Coaching" title="Coaching" description="Les coachs du club et la prise de cours." heroSlot="coaching.hero" galleries={[{ name: "coaching", title: "Coaching" }]} />;
}
