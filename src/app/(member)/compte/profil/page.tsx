import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Mon profil" };

export default function Page() {
  return <StubPage eyebrow="Espace membre" title="Mon profil" description="Informations personnelles et préférences." />;
}
