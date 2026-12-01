import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Gestion des abonnements" };

export default function Page() {
  return <StubPage eyebrow="Administration" title="Gestion des abonnements" description="Offres et avantages." />;
}
