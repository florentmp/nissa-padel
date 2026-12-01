import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { PageHeader, Section } from "@/components/ui/admin-ui";
import { euros } from "@/lib/admin";
import { fmtDateTime } from "@/lib/time";

export const metadata: Metadata = { title: "Mes abonnements" };
export const dynamic = "force-dynamic";

export default async function MyPlans() {
  const user = await requireUser();
  const db = await createClient();
  const [{ data: bal }, { data: buys }] = await Promise.all([
    db.from("credit_balances").select("balance_cents").eq("user_id", user.id).maybeSingle(),
    db.from("payments").select("id,amount_cents,status,created_at,plan:plans(name,credit_cents)").eq("user_id", user.id).eq("purpose", "plan").in("status", ["succeeded", "partially_refunded", "refunded"]).order("created_at", { ascending: false }),
  ]);
  return (
    <>
      <PageHeader eyebrow="Espace membre" title="Mes abonnements" description="Chaque abonnement ajoute des crédits à votre solde. Ils servent à réserver des terrains et des cours." />
      <div className="mb-12 border border-ink p-8">
        <p className="eyebrow text-mute">Solde de crédits</p>
        <p className="mt-4 font-display text-6xl font-semibold tracking-tightest">{euros(bal?.balance_cents ?? 0)}</p>
        <Link href="/abonnements" className="btn btn-dark mt-6">Souscrire un abonnement</Link>
      </div>
      <Section title="Mes souscriptions">
        {!buys?.length ? <p className="border border-line p-6 text-mute">Aucun abonnement souscrit pour l'instant.</p> : (
          <ul className="border-t border-line">
            {buys.map((b: any) => { const plan = Array.isArray(b.plan) ? b.plan[0] : b.plan; return (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-4">
                <div><p className="font-medium">{plan?.name ?? "Abonnement"}</p><p className="text-sm capitalize text-mute">{fmtDateTime(b.created_at)}</p></div>
                <p className="text-right">{euros(b.amount_cents)} payés{plan ? ` · ${euros(plan.credit_cents)} de crédits` : ""}</p>
              </li>); })}
          </ul>
        )}
      </Section>
    </>
  );
}
