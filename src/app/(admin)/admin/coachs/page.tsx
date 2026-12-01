import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Gestion des coachs" };

export default function Page() {
  return <StubPage eyebrow="Administration" title="Gestion des coachs" description="Profils et disponibilités des coachs." />;
}
