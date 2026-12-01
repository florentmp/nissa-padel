import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSlot } from "@/lib/media";
import { SlotImage } from "@/components/media/slot-image";
import { addDays, fmtDate, fmtTime, parseRange, todayParis, weekdayOf, zonedToUtc } from "@/lib/time";
import { euros } from "@/lib/admin";

export const metadata: Metadata = { title: "Réserver un terrain" };
export const dynamic = "force-dynamic";

const STEP_MIN = 30;
type SP = { activite?: string; date?: string; duree?: string };

export default async function ReservationPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const db = await createClient();
  const hero = await getSlot("reservation.hero");
  const activity = sp.activite === "padel" || sp.activite === "pickleball" ? sp.activite : null;

  const header = (
    <section className="on-dark relative isolate overflow-hidden bg-ink text-paper">
      {hero && (<><SlotImage slot={hero} priority /><div aria-hidden className="absolute inset-0 bg-ink/50" /></>)}
      <div className="container-x relative pb-12 pt-16 md:pb-16 md:pt-24">
        <p className="eyebrow text-paper/70">Réservation</p>
        <h1 className="mt-4 font-display text-5xl font-semibold leading-none tracking-tightest md:text-7xl">Réserver un terrain</h1>
      </div>
    </section>
  );

  if (!activity) {
    return (
      <>
        {header}
        <section className="container-x py-12 md:py-16">
          <p className="eyebrow text-mute">Étape 1 — Choisissez une activité</p>
          <div className="mt-6 grid border-l border-t border-ink md:grid-cols-2">
            {[["padel", "Padel"], ["pickleball", "Pickleball"]].map(([id, label]) => (
              <Link key={id} href={`/reservation?activite=${id}`} className="group border-b border-r border-ink p-8 transition-colors hover:bg-ink hover:text-paper md:p-12">
                <span className="font-display text-5xl font-semibold tracking-tightest md:text-7xl">{label}</span>
              </Link>
            ))}
          </div>
        </section>
      </>
    );
  }

  const [{ data: rules }, { data: courts }] = await Promise.all([
    db.from("price_rules").select("duration_minutes,price_cents").eq("activity", activity).eq("active", true).order("duration_minutes"),
    db.from("courts").select("id,name").eq("activity", activity).eq("active", true).order("position").order("name"),
  ]);

  const today = todayParis();
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) && sp.date >= today && sp.date <= addDays(today, 60) ? sp.date : null;
  const rule = rules?.find((r: any) => String(r.duration_minutes) === sp.duree) ?? null;
  const ready = Boolean(rules?.length && courts?.length);

  type Slot = { start: Date; free: boolean };
  let hoursMsg: string | null = null;
  const grid: { court: { id: string; name: string }; slots: Slot[] }[] = [];

  if (ready && date && rule) {
    const { data: oh } = await db.from("opening_hours").select("opens,closes,closed").eq("weekday", weekdayOf(date)).maybeSingle();
    if (!oh || oh.closed) hoursMsg = "Le club est fermé ce jour-là.";
    else {
      const [oH, oM] = oh.opens.slice(0, 5).split(":").map(Number);
      const [cH, cM] = oh.closes.slice(0, 5).split(":").map(Number);
      const openMin = oH * 60 + oM, closeMin = cH * 60 + cM;
      const { data: busy } = await db.rpc("busy_slots", { p_from: zonedToUtc(date, "00:00").toISOString(), p_to: zonedToUtc(addDays(date, 1), "00:00").toISOString() });
      const busyList: { court: string; a: Date; b: Date }[] = (busy ?? []).flatMap((b: any) => { const r = parseRange(b.during); return r ? [{ court: b.court_id as string, a: r[0], b: r[1] }] : []; });
      const now = new Date();
      for (const court of courts!) {
        const slots: Slot[] = [];
        for (let m = openMin; m + rule.duration_minutes <= closeMin; m += STEP_MIN) {
          const start = zonedToUtc(date, `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
          if (start <= now) continue;
          const end = new Date(+start + rule.duration_minutes * 60000);
          slots.push({ start, free: !busyList.some((b) => b.court === court.id && b.a < end && b.b > start) });
        }
        grid.push({ court, slots });
      }
    }
  }

  return (
    <>
      {header}
      <section className="container-x py-12 md:py-16">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
          <p className="font-display text-3xl font-semibold capitalize tracking-tighter">{activity}</p>
          <Link href="/reservation" className="border-b border-ink text-sm uppercase tracking-[0.12em]">Changer d'activité</Link>
        </div>

        {!ready ? (
          <p className="mt-10 border border-line p-6 text-mute">La réservation de {activity} n'est pas encore ouverte (terrains ou tarifs en cours de configuration).</p>
        ) : (
          <form method="get" className="mt-10 grid gap-8 md:grid-cols-[1fr_2fr_auto] md:items-end">
            <input type="hidden" name="activite" value={activity} />
            <div>
              <label htmlFor="date" className="label">Étape 2 — Date</label>
              <input id="date" name="date" type="date" required min={today} max={addDays(today, 60)} defaultValue={date ?? today} className="field" />
            </div>
            <fieldset>
              <legend className="label">Étape 3 — Durée</legend>
              <div className="flex flex-wrap gap-3">
                {rules!.map((r: any, i: number) => (
                  <label key={r.duration_minutes} className="cursor-pointer">
                    <input type="radio" name="duree" value={r.duration_minutes} defaultChecked={rule ? rule.duration_minutes === r.duration_minutes : i === 0} className="peer sr-only" />
                    <span className="block border border-ink px-5 py-3.5 peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
                      {r.duration_minutes} min · {euros(r.price_cents)}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <button className="btn btn-dark">Voir les disponibilités</button>
          </form>
        )}

        {hoursMsg && <p className="mt-10 border border-ink p-6">{hoursMsg}</p>}

        {date && rule && !hoursMsg && (
          <div className="mt-14">
            <p className="eyebrow text-mute">Étape 4 — Choisissez un créneau · <span className="capitalize">{fmtDate(zonedToUtc(date, "12:00"))}</span> · {rule.duration_minutes} min · {euros(rule.price_cents)}</p>
            <div className="mt-6 space-y-10">
              {grid.map(({ court, slots }) => (
                <div key={court.id}>
                  <h2 className="font-display text-2xl font-semibold tracking-tighter">{court.name}</h2>
                  {slots.length === 0 ? (
                    <p className="mt-3 text-mute">Plus de créneau disponible aujourd'hui.</p>
                  ) : (
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {slots.map((s) => (
                        <li key={+s.start}>
                          {s.free ? (
                            <Link href={`/reservation/confirmer?terrain=${court.id}&debut=${encodeURIComponent(s.start.toISOString())}&duree=${rule.duration_minutes}`} className="block border border-ink px-4 py-3 text-sm transition-colors hover:bg-ink hover:text-paper">{fmtTime(s.start)}</Link>
                          ) : (
                            <span aria-label={`${fmtTime(s.start)} indisponible`} className="block border border-line px-4 py-3 text-sm text-mute line-through">{fmtTime(s.start)}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
