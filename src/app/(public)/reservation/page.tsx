import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Réserver un terrain" };

export default function Page() {
  return (
    <div className="container-x">
      <StubPage eyebrow="Réservation" title="Réserver un terrain" description="Parcours de réservation : activité, date, terrain, créneau, durée, joueurs, paiement." />
    </div>
  );
}
