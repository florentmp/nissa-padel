import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Gestion des horaires" };

export default function Page() {
  return <StubPage eyebrow="Administration" title="Gestion des horaires" description="Horaires d'ouverture et durées." />;
}
