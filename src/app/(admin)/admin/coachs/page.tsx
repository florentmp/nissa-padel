import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Flash, PageHeader, Section } from "@/components/ui/admin-ui";
import { createCoach, updateCoach } from "./actions";

export const metadata: Metadata = { title: "Gestion des coachs" };
export const dynamic = "force-dynamic";

export default async function CoachesPage({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const db = await createClient();
  const { data: coaches } = await db.from("coaches").select("id,display_name,bio,hourly_rate_cents,active").order("display_name");
  return (
    <>
      <PageHeader title="Gestion des coachs" description="Le tarif horaire du coach s'ajoute au prix du terrain lors de la réservation d'un cours. Un coach inactif n'apparaît plus sur le site." />
      <Flash ok={sp.ok} erreur={sp.erreur} />
      <Section title="Ajouter un coach">
        <form action={createCoach} className="grid gap-4 md:grid-cols-[1fr_2fr_1fr_auto] md:items-end">
          <div><label className="label" htmlFor="n">Nom</label><input id="n" name="display_name" required maxLength={60} className="field" /></div>
          <div><label className="label" htmlFor="b">Présentation</label><input id="b" name="bio" maxLength={500} className="field" /></div>
          <div><label className="label" htmlFor="r">Tarif / heure (€)</label><input id="r" name="rate" inputMode="decimal" required className="field" /></div>
          <button className="btn btn-dark">Ajouter</button>
        </form>
      </Section>
      <Section title={`Coachs (${coaches?.length ?? 0})`}>
        <ul className="border-t border-line">
          {(coaches ?? []).map((c: any) => (
            <li key={c.id} className="border-b border-line py-4">
              <form action={updateCoach} className="grid items-end gap-4 md:grid-cols-[1fr_2fr_1fr_auto_auto]">
                <input type="hidden" name="id" value={c.id} />
                <div><label className="label" htmlFor={`n${c.id}`}>Nom</label><input id={`n${c.id}`} name="display_name" defaultValue={c.display_name} required className="field" /></div>
                <div><label className="label" htmlFor={`b${c.id}`}>Présentation</label><input id={`b${c.id}`} name="bio" defaultValue={c.bio ?? ""} className="field" /></div>
                <div><label className="label" htmlFor={`r${c.id}`}>Tarif / heure (€)</label><input id={`r${c.id}`} name="rate" inputMode="decimal" defaultValue={((c.hourly_rate_cents ?? 0) / 100).toFixed(2).replace(".", ",")} required className="field" /></div>
                <label className="flex items-center gap-2 py-3.5 text-sm"><input type="checkbox" name="active" defaultChecked={c.active} className="h-4 w-4 accent-black" /> Actif</label>
                <button className="btn btn-outline !py-3">Enregistrer</button>
              </form>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
