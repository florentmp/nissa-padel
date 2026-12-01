import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Flash, PageHeader, Section } from "@/components/ui/admin-ui";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { euros } from "@/lib/admin";
import { fmtDateTime } from "@/lib/time";
import { PAY_PURPOSE } from "@/lib/payments";
import { refundPayment } from "./actions";

export const metadata: Metadata = { title: "Gestion des remboursements" };
export const dynamic = "force-dynamic";

export default async function RefundsAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const db = await createClient();
  const [{ data: payments }, { data: refunds }] = await Promise.all([
    db.from("payments").select("id,amount_cents,refunded_cents,purpose,created_at,user:profiles(full_name,email)").in("status", ["succeeded", "partially_refunded"]).not("stripe_payment_intent", "is", null).order("created_at", { ascending: false }).limit(100),
    db.from("refunds").select("id,amount_cents,reason,created_at,payment:payments(purpose,user:profiles(full_name,email))").order("created_at", { ascending: false }).limit(100),
  ]);
  const one = (x: any) => (Array.isArray(x) ? x[0] : x);
  return (
    <>
      <PageHeader title="Gestion des remboursements" description="Remboursement sur la carte du client. Pour un abonnement, les crédits correspondants sont retirés (impossible s'ils sont déjà dépensés). Un remboursement total annule la réservation liée." />
      <Flash ok={sp.ok} erreur={sp.erreur} />
      <Section title="Paiements remboursables">
        {!payments?.length ? <p className="border border-line p-6 text-mute">Aucun paiement par carte à rembourser.</p> : (
          <ul className="border-t border-line">
            {payments.map((p: any) => { const u = one(p.user); const left = p.amount_cents - p.refunded_cents; return (
              <li key={p.id} className="border-b border-line py-4">
                <form action={refundPayment} className="grid items-end gap-4 md:grid-cols-[2fr_1fr_2fr_auto]">
                  <input type="hidden" name="id" value={p.id} />
                  <div><p className="font-medium">{PAY_PURPOSE[p.purpose] ?? p.purpose} · {u?.full_name || u?.email || "—"}</p><p className="text-sm capitalize text-mute">{fmtDateTime(p.created_at)} · {euros(p.amount_cents)} payés · {euros(left)} remboursables</p></div>
                  <div><label className="label" htmlFor={`m${p.id}`}>Montant (€)</label><input id={`m${p.id}`} name="amount" inputMode="decimal" defaultValue={(left / 100).toFixed(2).replace(".", ",")} required className="field" /></div>
                  <div><label className="label" htmlFor={`r${p.id}`}>Motif (facultatif)</label><input id={`r${p.id}`} name="reason" maxLength={200} className="field" /></div>
                  <ConfirmButton message="Rembourser ce paiement sur la carte du client ? Cette action est définitive." className="btn btn-outline !py-3">Rembourser</ConfirmButton>
                </form>
              </li>); })}
          </ul>
        )}
      </Section>
      <Section title="Historique">
        {!refunds?.length ? <p className="border border-line p-6 text-mute">Aucun remboursement.</p> : (
          <ul className="border-t border-line">
            {refunds.map((r: any) => { const pay = one(r.payment); const u = one(pay?.user); return (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-4">
                <div><p>{PAY_PURPOSE[pay?.purpose] ?? "Paiement"} · {u?.full_name || u?.email || "—"}</p><p className="text-sm capitalize text-mute">{fmtDateTime(r.created_at)}{r.reason ? ` · ${r.reason}` : ""}</p></div>
                <p className="font-display text-xl font-semibold">{euros(r.amount_cents)}</p>
              </li>); })}
          </ul>
        )}
      </Section>
    </>
  );
}
