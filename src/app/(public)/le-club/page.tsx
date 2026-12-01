import type { Metadata } from "next";
import { PublicPage } from "@/components/media/public-page";

export const metadata: Metadata = { title: "Le club" };

export default function Page() {
  return <PublicPage eyebrow="Le club" title="Le club" description="Présentation du club, des terrains et de l'équipe." heroSlot="club.hero" galleries={[{ name: "club", title: "Le club" }, { name: "terrains", title: "Les terrains" }]} />;
}
