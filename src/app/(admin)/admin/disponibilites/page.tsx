import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Gestion des disponibilités" };

export default function Page() {
  return <StubPage eyebrow="Administration" title="Gestion des disponibilités" description="Fermetures, blocages et créneaux." />;
}
