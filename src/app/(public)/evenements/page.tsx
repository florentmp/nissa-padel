import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Événements et tournois" };

export default function Page() {
  return (
    <div className="container-x">
      <StubPage eyebrow="Événements" title="Événements et tournois" description="Calendrier, inscriptions et listes d'attente." />
    </div>
  );
}
