import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Statistiques et rapports" };

export default function Page() {
  return <StubPage eyebrow="Administration" title="Statistiques et rapports" description="Fréquentation, chiffre d'affaires, exports." />;
}
