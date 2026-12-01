import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Mes paiements" };

export default function Page() {
  return <StubPage eyebrow="Espace membre" title="Mes paiements" description="Historique des paiements." />;
}
