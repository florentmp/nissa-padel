import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui/admin-ui";
import { euros } from "@/lib/admin";
import { fmtDateTime } from "@/lib/time";

export const metadata: Metadata = { title: "Mes crédits" };
export const dynamic = "force-dynamic";

const KIND: Record<string, string> = { plan_purchase: "Abonnement", booking_debit: "Réservation", booking_refund: "Remboursement de réservation", event_debit: "Événement", event_refund: "Remboursement d'événement", admin_adjustment: "Ajustement du club" };

export default async function MyCredits() {
  const user = await requireUser();
  const db = await createClient();
  const [{ data: bal }, { data: rows }] = await Promise.all([
    db.from("credit_balances").select("balance_cents").eq("user_id", user.id).maybeSingle(),
    db.from("credit_ledger").select("id,delta_cents,kind,note,created_at").eq("user_id", user.id).order("id", { ascending: false }).limit(100),
  ]);
  return (
    <>
      <PageHeader eyebrow="Espace membre" title="Mes crédits" description="Solde et historique complet de vos mouvements." />
      <div className="mb-12 border border-ink p-8">
        <p className="eyebrow text-mute">Solde disponible</p>
        <p className="mt-4 font-display text-6xl font-semibold tracking-tightest">{euros(bal?.balance_cents ?? 0)}</p>
        <Link href="/abonnements" className="btn btn-outline mt-6">Recharger</Link>
      </div>
      {!rows?.length ? <p className="border border-line p-6 text-mute">Aucun mouvement pour l'instant.</p> : (
        <ul className="border-t border-line">
          {rows.map((r: any) => (
            <li key={r.id} className="flex items-center justify-between gap-4 border-b border-line py-4">
              <div><p>{KIND[r.kind] ?? r.kind}{r.note ? ` — ${r.note}` : ""}</p><p className="text-sm capitalize text-mute">{fmtDateTime(r.created_at)}</p></div>
              <p className={`font-display text-xl font-semibold ${r.delta_cents < 0 ? "" : "text-ink"}`}>{r.delta_cents > 0 ? "+" : ""}{euros(r.delta_cents)}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
