import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Gestion des tournois" };

export default function Page() {
  return <StubPage eyebrow="Administration" title="Gestion des tournois" description="Tournois, catégories et inscriptions." />;
}
