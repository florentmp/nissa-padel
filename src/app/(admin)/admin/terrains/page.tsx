import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Flash, PageHeader, Section } from "@/components/ui/admin-ui";
import { createCourt, updateCourt } from "./actions";

export const metadata: Metadata = { title: "Terrains" };

export default async function CourtsPage({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const db = await createClient();
  const { data: courts } = await db.from("courts").select("id,name,activity,active,position").order("position").order("name");

  return (
    <>
      <PageHeader title="Gestion des terrains" description="Un terrain désactivé n'apparaît plus à la réservation ; ses réservations existantes sont conservées." />
      <Flash ok={sp.ok} erreur={sp.erreur} />

      <Section title="Ajouter un terrain">
        <form action={createCourt} className="grid gap-4 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end">
          <div><label className="label" htmlFor="n">Nom</label><input id="n" name="name" required maxLength={60} placeholder="Terrain 1" className="field" /></div>
          <div><label className="label" htmlFor="a">Activité</label>
            <select id="a" name="activity" className="field"><option value="padel">Padel</option><option value="pickleball">Pickleball</option></select></div>
          <div><label className="label" htmlFor="p">Ordre</label><input id="p" name="position" type="number" min={0} defaultValue={0} className="field" /></div>
          <button className="btn btn-dark">Ajouter</button>
        </form>
      </Section>

      <Section title={`Terrains (${courts?.length ?? 0})`}>
        {!courts?.length ? (
          <p className="border border-line p-6 text-mute">Aucun terrain pour l'instant. Ajoutez-en un ci-dessus : la réservation en dépend.</p>
        ) : (
          <ul className="border-t border-line">
            {courts.map((c) => (
              <li key={c.id} className="border-b border-line py-4">
                <form action={updateCourt} className="grid items-end gap-4 md:grid-cols-[2fr_1fr_1fr_auto_auto]">
                  <input type="hidden" name="id" value={c.id} />
                  <div><label className="label" htmlFor={`n${c.id}`}>Nom</label><input id={`n${c.id}`} name="name" defaultValue={c.name} required className="field" /></div>
                  <div><span className="label">Activité</span><p className="py-3.5 capitalize">{c.activity}</p></div>
                  <div><label className="label" htmlFor={`p${c.id}`}>Ordre</label><input id={`p${c.id}`} name="position" type="number" min={0} defaultValue={c.position} className="field" /></div>
                  <label className="flex items-center gap-2 py-3.5 text-sm"><input type="checkbox" name="active" defaultChecked={c.active} className="h-4 w-4 accent-black" /> Actif</label>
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
