import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Abonnements" };

export default function Page() {
  return (
    <div className="container-x">
      <StubPage eyebrow="Abonnements" title="Abonnements" description="Détail des offres et souscription en ligne." />
    </div>
  );
}
