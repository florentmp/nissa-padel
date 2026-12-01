import type { Metadata } from "next";
import { PublicPage } from "@/components/media/public-page";

export const metadata: Metadata = { title: "Contact" };

export default function Page() {
  return <PublicPage eyebrow="Contact" title="Contact" description="Coordonnées, plan d'accès et formulaire de contact." heroSlot="contact.hero" galleries={[]} />;
}
