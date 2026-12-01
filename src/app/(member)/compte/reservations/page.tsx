import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Mes réservations" };

export default function Page() {
  return <StubPage eyebrow="Espace membre" title="Mes réservations" description="Réservations à venir et passées, annulations." />;
}
