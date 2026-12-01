import type { Metadata } from "next";
import { StubPage } from "@/components/ui/stub-page";

export const metadata: Metadata = { title: "Vidéos et replays" };

export default function Page() {
  return <StubPage eyebrow="Espace membre" title="Vidéos et replays" description="Replays de vos matchs et contenus du club." />;
}
