import { PanelShell } from "@/components/layout/sidebar";
import { requireAdmin } from "@/lib/auth";
import { ADMIN_NAV } from "@/lib/site";

export const metadata = { title: { default: "Administration", template: "%s — Administration" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <PanelShell title="Admin" nav={ADMIN_NAV}>{children}</PanelShell>;
}
