import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return <StubPage eyebrow="Administration" title="Dashboard" description="Activité du club en un coup d'œil." />;
}
