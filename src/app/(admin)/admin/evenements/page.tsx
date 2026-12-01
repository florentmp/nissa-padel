import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Gestion des événements" };

export default function Page() {
  return <StubPage eyebrow="Administration" title="Gestion des événements" description="Création et suivi des événements." />;
}
