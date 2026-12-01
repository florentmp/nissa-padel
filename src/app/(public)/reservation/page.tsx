import type { Metadata } from "next";
import { PublicPage } from "@/components/media/public-page";

export const metadata: Metadata = { title: "Réserver un terrain" };

export default function Page() {
  return <PublicPage eyebrow="Réservation" title="Réserver un terrain" description="Parcours de réservation : activité, date, terrain, créneau, durée, joueurs, paiement." heroSlot="reservation.hero" galleries={[]} />;
}
