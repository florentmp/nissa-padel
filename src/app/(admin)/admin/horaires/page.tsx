import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Flash, PageHeader } from "@/components/ui/admin-ui";
import { saveHours } from "./actions";

export const metadata: Metadata = { title: "Horaires" };

const DAYS = [
  { d: 1, l: "Lundi" }, { d: 2, l: "Mardi" }, { d: 3, l: "Mercredi" }, { d: 4, l: "Jeudi" },
  { d: 5, l: "Vendredi" }, { d: 6, l: "Samedi" }, { d: 0, l: "Dimanche" },
];

export default async function HoursPage({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const db = await createClient();
  const { data } = await db.from("opening_hours").select("weekday,opens,closes,closed");
  const byDay = new Map((data ?? []).map((h) => [h.weekday, h]));

  return (
    <>
      <PageHeader title="Gestion des horaires" description="Heures d'ouverture à Nice. Aucune réservation n'est possible en dehors de ces plages ; une réservation ne peut pas dépasser l'heure de fermeture." />
      <Flash ok={sp.ok} erreur={sp.erreur} />
      <form action={saveHours} className="max-w-3xl">
        <div className="border-t border-line">
          {DAYS.map(({ d, l }) => {
            const h = byDay.get(d);
            return (
              <div key={d} className="grid grid-cols-[110px_1fr_1fr_auto] items-center gap-4 border-b border-line py-4">
                <span className="font-medium">{l}</span>
                <input aria-label={`${l} ouverture`} type="time" name={`opens_${d}`} defaultValue={h?.opens?.slice(0, 5) ?? "08:00"} required className="field" />
                <input aria-label={`${l} fermeture`} type="time" name={`closes_${d}`} defaultValue={h?.closes?.slice(0, 5) ?? "23:00"} required className="field" />
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={`closed_${d}`} defaultChecked={h?.closed} className="h-4 w-4 accent-black" /> Fermé</label>
              </div>
            );
          })}
        </div>
        <button className="btn btn-dark mt-8">Enregistrer les horaires</button>
      </form>
    </>
  );
}
