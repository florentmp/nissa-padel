import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Coaching" };

export default function Page() {
  return (
    <div className="container-x">
      <StubPage eyebrow="Coaching" title="Coaching" description="Les coachs du club et la prise de cours." />
    </div>
  );
}
