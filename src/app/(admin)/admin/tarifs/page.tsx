import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Flash, PageHeader, Section } from "@/components/ui/admin-ui";
import { createPrice, updatePrice } from "./actions";

export const metadata: Metadata = { title: "Tarifs" };

export default async function PricesPage({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const db = await createClient();
  const { data: rules } = await db.from("price_rules").select("id,activity,duration_minutes,price_cents,active").order("activity").order("duration_minutes");

  return (
    <>
      <PageHeader title="Gestion des tarifs" description="Prix d'une réservation par activité et par durée. Seules les durées actives sont proposées aux joueurs." />
      <Flash ok={sp.ok} erreur={sp.erreur} />

      <Section title="Ajouter un tarif">
        <form action={createPrice} className="grid gap-4 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
          <div><label className="label" htmlFor="a">Activité</label>
            <select id="a" name="activity" className="field"><option value="padel">Padel</option><option value="pickleball">Pickleball</option></select></div>
          <div><label className="label" htmlFor="d">Durée (minutes)</label><input id="d" name="duration_minutes" type="number" min={15} max={480} step={15} defaultValue={90} required className="field" /></div>
          <div><label className="label" htmlFor="p">Prix (€)</label><input id="p" name="price" inputMode="decimal" required placeholder="0,00" className="field" /></div>
          <button className="btn btn-dark">Ajouter</button>
        </form>
      </Section>

      <Section title={`Tarifs (${rules?.length ?? 0})`}>
        {!rules?.length ? (
          <p className="border border-line p-6 text-mute">Aucun tarif. Sans tarif actif, aucune réservation n'est possible.</p>
        ) : (
          <ul className="border-t border-line">
            {rules.map((r) => (
              <li key={r.id} className="border-b border-line py-4">
                <form action={updatePrice} className="grid items-end gap-4 md:grid-cols-[1fr_1fr_1fr_auto_auto]">
                  <input type="hidden" name="id" value={r.id} />
                  <div><span className="label">Activité</span><p className="py-3.5 capitalize">{r.activity}</p></div>
                  <div><span className="label">Durée</span><p className="py-3.5">{r.duration_minutes} min</p></div>
                  <div><label className="label" htmlFor={`p${r.id}`}>Prix (€)</label><input id={`p${r.id}`} name="price" inputMode="decimal" defaultValue={(r.price_cents / 100).toFixed(2).replace(".", ",")} required className="field" /></div>
                  <label className="flex items-center gap-2 py-3.5 text-sm"><input type="checkbox" name="active" defaultChecked={r.active} className="h-4 w-4 accent-black" /> Actif</label>
                  <button className="btn btn-outline !py-3">Enregistrer</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
