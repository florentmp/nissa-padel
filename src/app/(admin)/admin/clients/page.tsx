import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Gestion des clients" };

export default function Page() {
  return <StubPage eyebrow="Administration" title="Gestion des clients" description="Comptes, historique et soldes des membres." />;
}
