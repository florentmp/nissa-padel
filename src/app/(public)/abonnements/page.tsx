import type { Metadata } from "next";
import { PublicPage } from "@/components/media/public-page";

export const metadata: Metadata = { title: "Abonnements" };

export default function Page() {
  return <PublicPage eyebrow="Abonnements" title="Abonnements" description="Détail des offres et souscription en ligne." heroSlot="plans.hero" galleries={[]} />;
}
