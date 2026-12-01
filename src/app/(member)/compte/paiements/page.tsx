import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui/admin-ui";
import { euros } from "@/lib/admin";
import { fmtDateTime } from "@/lib/time";
import { PAY_PURPOSE, PAY_STATUS } from "@/lib/payments";

export const metadata: Metadata = { title: "Mes paiements" };
export const dynamic = "force-dynamic";

export default async function MyPayments() {
  const user = await requireUser();
  const db = await createClient();
  const { data } = await db.from("payments").select("id,amount_cents,refunded_cents,status,purpose,created_at,receipt_url").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100);
  return (
    <>
      <PageHeader eyebrow="Espace membre" title="Mes paiements" description="Vos paiements par carte bancaire. Les réservations payées avec des crédits figurent dans Mes crédits." />
      {!data?.length ? <p className="border border-line p-6 text-mute">Aucun paiement par carte pour l'instant.</p> : (
        <ul className="border-t border-line">
          {data.map((p: any) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-4">
              <div><p className="font-medium">{PAY_PURPOSE[p.purpose] ?? p.purpose}</p><p className="text-sm capitalize text-mute">{fmtDateTime(p.created_at)} · {PAY_STATUS[p.status] ?? p.status}</p></div>
              <p className="text-right font-display text-xl font-semibold">{euros(p.amount_cents)}{p.refunded_cents > 0 && <span className="block text-sm font-normal text-mute">dont {euros(p.refunded_cents)} remboursés</span>}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
