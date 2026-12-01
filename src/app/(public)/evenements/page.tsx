import type { Metadata } from "next";
import { PublicPage } from "@/components/media/public-page";

export const metadata: Metadata = { title: "Événements et tournois" };

export default function Page() {
  return <PublicPage eyebrow="Événements" title="Événements et tournois" description="Calendrier, inscriptions et listes d'attente." heroSlot="events.hero" galleries={[{ name: "evenements", title: "En images" }]} />;
}
