import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Le club" };

export default function Page() {
  return (
    <div className="container-x">
      <StubPage eyebrow="Le club" title="Le club" description="Présentation du club, des terrains et de l'équipe." />
    </div>
  );
}
