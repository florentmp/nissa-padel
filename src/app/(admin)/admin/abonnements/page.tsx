import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Flash, PageHeader } from "@/components/ui/admin-ui";
import { updatePlan } from "./actions";

export const metadata: Metadata = { title: "Gestion des abonnements" };
export const dynamic = "force-dynamic";

export default async function PlansAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const db = await createClient();
  const [{ data: plans }, { data: sold }] = await Promise.all([
    db.from("plans").select("id,name,pay_cents,credit_cents,perks,active").order("position"),
    db.from("payments").select("plan_id").eq("purpose", "plan").in("status", ["succeeded", "partially_refunded", "refunded"]),
  ]);
  const count = new Map<string, number>();
  (sold ?? []).forEach((s: any) => count.set(s.plan_id, (count.get(s.plan_id) ?? 0) + 1));
  const fmt = (c: number) => (c / 100).toFixed(2).replace(".", ",");
  return (
    <>
      <PageHeader title="Gestion des abonnements" description="Prix payé, crédits offerts et avantages de chaque offre. Un changement ne modifie pas les abonnements déjà souscrits." />
      <Flash ok={sp.ok} erreur={sp.erreur} />
      <ul className="border-t border-line">
        {(plans ?? []).map((p: any) => (
          <li key={p.id} className="border-b border-line py-6">
            <form action={updatePlan} className="grid items-end gap-4 md:grid-cols-[1fr_1fr_1fr_2fr_auto_auto]">
              <input type="hidden" name="id" value={p.id} />
              <div><span className="label">Offre</span><p className="py-3.5 font-display text-2xl font-semibold">{p.name}</p><p className="text-sm text-mute">{count.get(p.id) ?? 0} vente(s)</p></div>
              <div><label className="label" htmlFor={`p${p.id}`}>Prix payé (€)</label><input id={`p${p.id}`} name="pay" inputMode="decimal" defaultValue={fmt(p.pay_cents)} required className="field" /></div>
              <div><label className="label" htmlFor={`c${p.id}`}>Crédits offerts (€)</label><input id={`c${p.id}`} name="credit" inputMode="decimal" defaultValue={fmt(p.credit_cents)} required className="field" /></div>
              <div><label className="label" htmlFor={`a${p.id}`}>Avantages (un par ligne)</label><textarea id={`a${p.id}`} name="perks" rows={2} defaultValue={(p.perks ?? []).join("\n")} className="field" /></div>
              <label className="flex items-center gap-2 py-3.5 text-sm"><input type="checkbox" name="active" defaultChecked={p.active} className="h-4 w-4 accent-black" /> Active</label>
              <button className="btn btn-outline !py-3">Enregistrer</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
