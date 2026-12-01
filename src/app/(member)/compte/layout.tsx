import { PanelShell } from "@/components/layout/sidebar";
import { requireUser } from "@/lib/auth";
import { MEMBER_NAV } from "@/lib/site";

export const metadata = { title: { default: "Mon espace", template: "%s — Mon espace" }, robots: { index: false } };

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return <PanelShell title="Membre" nav={MEMBER_NAV}>{children}</PanelShell>;
}
