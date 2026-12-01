import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Tableau de bord" };

export default function Page() {
  return <StubPage eyebrow="Espace membre" title="Tableau de bord" description="Vue d'ensemble : prochaines réservations, solde de crédits, événements." />;
}
