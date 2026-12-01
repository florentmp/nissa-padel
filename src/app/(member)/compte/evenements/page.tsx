import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Mes événements" };

export default function Page() {
  return <StubPage eyebrow="Espace membre" title="Mes événements" description="Inscriptions, listes d'attente et participations." />;
}
