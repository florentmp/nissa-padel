import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Contact" };

export default function Page() {
  return (
    <div className="container-x">
      <StubPage eyebrow="Contact" title="Contact" description="Coordonnées, plan d'accès et formulaire de contact." />
    </div>
  );
}
