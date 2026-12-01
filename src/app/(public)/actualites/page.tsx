import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Actualités" };

export default function Page() {
  return (
    <div className="container-x">
      <StubPage eyebrow="Actualités" title="Actualités" description="Les nouvelles du club." />
    </div>
  );
}
