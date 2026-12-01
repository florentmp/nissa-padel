import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Mes abonnements" };

export default function Page() {
  return <StubPage eyebrow="Espace membre" title="Mes abonnements" description="Offres souscrites et recharges." />;
}
