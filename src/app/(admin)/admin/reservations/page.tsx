import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Gestion des réservations" };

export default function Page() {
  return <StubPage eyebrow="Administration" title="Gestion des réservations" description="Toutes les réservations, modifications et annulations." />;
}
