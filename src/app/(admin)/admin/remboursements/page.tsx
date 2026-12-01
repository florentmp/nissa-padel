import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Gestion des remboursements" };

export default function Page() {
  return <StubPage eyebrow="Administration" title="Gestion des remboursements" description="Demandes et remboursements." />;
}
