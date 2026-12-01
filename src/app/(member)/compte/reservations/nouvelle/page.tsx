import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Nouvelle réservation" };

export default function Page() {
  return <StubPage eyebrow="Espace membre" title="Nouvelle réservation" description="Choisissez activité, date, terrain, créneau, durée et joueurs." />;
}
