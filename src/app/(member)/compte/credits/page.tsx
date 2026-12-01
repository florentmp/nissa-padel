import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Mes crédits" };

export default function Page() {
  return <StubPage eyebrow="Espace membre" title="Mes crédits" description="Solde et historique des mouvements de crédits." />;
}
