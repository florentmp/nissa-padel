import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui/admin-ui";
import { euros } from "@/lib/admin";
import { fmtDateTime } from "@/lib/time";

export const metadata: Metadata = { title: "Mes factures" };
export const dynamic = "force-dynamic";

const PURPOSE: Record<string, string> = { plan: "Abonnement", booking: "Réservation", event: "Événement" };

export default async function MyReceipts() {
  const user = await requireUser();
  const db = await createClient();
  const { data } = await db.from("payments").select("id,amount_cents,purpose,created_at,receipt_url").eq("user_id", user.id).in("status", ["succeeded", "partially_refunded", "refunded"]).order("created_at", { ascending: false }).limit(100);
  return (
    <>
      <PageHeader eyebrow="Espace membre" title="Mes factures" description="Reçu officiel de chaque paiement par carte, émis par notre prestataire de paiement." />
      {!data?.length ? <p className="border border-line p-6 text-mute">Aucun reçu disponible pour l'instant.</p> : (
        <ul className="border-t border-line">
          {data.map((p: any) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-4">
              <div><p className="font-medium">{PURPOSE[p.purpose] ?? p.purpose} — {euros(p.amount_cents)}</p><p className="text-sm capitalize text-mute">{fmtDateTime(p.created_at)}</p></div>
              {p.receipt_url ? <a href={p.receipt_url} target="_blank" rel="noopener noreferrer" className="btn btn-outline !py-3">Ouvrir le reçu</a> : <span className="text-sm text-mute">Reçu non disponible</span>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
