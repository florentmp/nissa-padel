import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui/admin-ui";
import { euros } from "@/lib/admin";
import { fmtDateTime } from "@/lib/time";
import { PAY_PURPOSE, PAY_STATUS } from "@/lib/payments";
import { isStripeConfigured } from "@/lib/stripe";

export const metadata: Metadata = { title: "Gestion des paiements" };
export const dynamic = "force-dynamic";

export default async function PaymentsAdmin() {
  const db = await createClient();
  const { data } = await db.from("payments").select("id,amount_cents,refunded_cents,status,purpose,created_at,receipt_url,user:profiles(full_name,email)").order("created_at", { ascending: false }).limit(200);
  const rows = (data ?? []).map((p: any) => ({ ...p, user: Array.isArray(p.user) ? p.user[0] : p.user }));
  const total = rows.filter((p: any) => ["succeeded", "partially_refunded", "refunded"].includes(p.status)).reduce((s: number, p: any) => s + p.amount_cents - p.refunded_cents, 0);
  return (
    <>
      <PageHeader title="Gestion des paiements" description="Les 200 derniers paiements par carte bancaire. Les paiements en crédits sont visibles dans la fiche de chaque client." />
      {!isStripeConfigured() && <p className="mb-8 border border-ink p-4 text-sm">Stripe n'est pas encore configuré sur ce site : aucun paiement par carte n'est possible.</p>}
      <div className="mb-10 border border-ink p-6"><p className="eyebrow text-mute">Encaissé (net des remboursements)</p><p className="mt-3 font-display text-5xl font-semibold tracking-tightest">{euros(total)}</p></div>
      {!rows.length ? <p className="border border-line p-6 text-mute">Aucun paiement.</p> : (
        <ul className="border-t border-line">
          {rows.map((p: any) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-4">
              <div><p className="font-medium">{PAY_PURPOSE[p.purpose] ?? p.purpose} · {p.user?.full_name || p.user?.email || "—"}</p><p className="text-sm capitalize text-mute">{fmtDateTime(p.created_at)} · {PAY_STATUS[p.status] ?? p.status}</p></div>
              <div className="flex items-center gap-4"><p className="font-display text-xl font-semibold">{euros(p.amount_cents)}</p>{p.receipt_url && <a href={p.receipt_url} target="_blank" rel="noopener noreferrer" className="border-b border-ink text-sm uppercase tracking-[0.12em]">Reçu</a>}</div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
