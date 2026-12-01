import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Administrateurs et permissions" };

export default function Page() {
  return <StubPage eyebrow="Administration" title="Administrateurs et permissions" description="Rôles et droits d'accès." />;
}
