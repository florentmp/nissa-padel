import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { addDays, fmtDate, fmtTime, parseRange, todayParis, weekdayOf, zonedToUtc } from "@/lib/time";
import { euros } from "@/lib/admin";

export const metadata: Metadata = { title: "Réserver un cours" };
export const dynamic = "force-dynamic";

const STEP_MIN = 30;
type SP = { coach?: string; activite?: string; date?: string; duree?: string };
type Range = { id: string; a: Date; b: Date };
const overlaps = (list: Range[], id: string, start: Date, end: Date) => list.some((x) => x.id === id && x.a < end && x.b > start);

export default async function CoachBookingPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const db = await createClient();
  const { data: coach } = sp.coach && /^[0-9a-f-]{36}$/.test(sp.coach)
    ? await db.from("coaches").select("id,display_name,hourly_rate_cents").eq("id", sp.coach).eq("active", true).maybeSingle()
    : { data: null };
  if (!coach) redirect("/coaching");

  const activity = sp.activite === "padel" || sp.activite === "pickleball" ? sp.activite : "padel";
  const [{ data: rules }, { data: courts }] = await Promise.all([
    db.from("price_rules").select("duration_minutes,price_cents").eq("activity", activity).eq("active", true).order("duration_minutes"),
    db.from("courts").select("id,name").eq("activity", activity).eq("active", true).order("position").order("name"),
  ]);
  const today = todayParis();
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) && sp.date >= today && sp.date <= addDays(today, 60) ? sp.date : null;
  const rule = rules?.find((r: any) => String(r.duration_minutes) === sp.duree) ?? null;
  const ready = Boolean(rules?.length && courts?.length && coach.hourly_rate_cents != null);
  const coachPrice = (mins: number) => Math.round((coach.hourly_rate_cents ?? 0) * mins / 60);

  let hoursMsg: string | null = null;
  const slots: { start: Date; courtId: string; courtName: string }[] = [];
  if (ready && date && rule) {
    const { data: oh } = await db.from("opening_hours").select("opens,closes,closed").eq("weekday", weekdayOf(date)).maybeSingle();
    if (!oh || oh.closed) hoursMsg = "Le club est fermé ce jour-là.";
    else {
      const [oH, oM] = oh.opens.slice(0, 5).split(":").map(Number);
      const [cH, cM] = oh.closes.slice(0, 5).split(":").map(Number);
      const from = zonedToUtc(date, "00:00").toISOString(), to = zonedToUtc(addDays(date, 1), "00:00").toISOString();
      const [{ data: busy }, { data: cbusy }] = await Promise.all([
        db.rpc("busy_slots", { p_from: from, p_to: to }),
        db.rpc("busy_coach_slots", { p_from: from, p_to: to }),
      ]);
      const toRanges = (rows: any[], key: string): Range[] => (rows ?? []).flatMap((b: any) => { const r = parseRange(b.during); return r ? [{ id: b[key] as string, a: r[0], b: r[1] }] : []; });
      const courtBusy = toRanges(busy ?? [], "court_id"), coachBusy = toRanges(cbusy ?? [], "coach_id");
      const now = new Date();
      for (let m = oH * 60 + oM; m + rule.duration_minutes <= cH * 60 + cM; m += STEP_MIN) {
        const start = zonedToUtc(date, `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
        if (start <= now) continue;
        const end = new Date(+start + rule.duration_minutes * 60000);
        if (overlaps(coachBusy, coach.id, start, end)) continue;
        const free = courts!.find((c: any) => !overlaps(courtBusy, c.id, start, end));
        if (free) slots.push({ start, courtId: free.id, courtName: free.name });
      }
    }
  }

  return (
    <div className="container-x py-12 md:py-20">
      <p className="eyebrow text-mute">Coaching</p>
      <h1 className="mt-4 font-display text-4xl font-semibold tracking-tightest md:text-6xl">Cours avec {coach.display_name}</h1>
      <Link href="/coaching" className="mt-4 inline-block border-b border-ink text-sm uppercase tracking-[0.12em]">Changer de coach</Link>

      {!ready ? (
        <p className="mt-10 border border-line p-6 text-mute">La réservation de cours n'est pas encore ouverte pour cette activité (terrains, tarifs ou tarif du coach manquants).</p>
      ) : (
        <form method="get" className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-[1fr_1fr_2fr_auto] lg:items-end">
          <input type="hidden" name="coach" value={coach.id} />
          <div>
            <label htmlFor="activite" className="label">Activité</label>
            <select id="activite" name="activite" defaultValue={activity} className="field"><option value="padel">Padel</option><option value="pickleball">Pickleball</option></select>
          </div>
          <div>
            <label htmlFor="date" className="label">Date</label>
            <input id="date" name="date" type="date" required min={today} max={addDays(today, 60)} defaultValue={date ?? today} className="field" />
          </div>
          <fieldset>
            <legend className="label">Durée</legend>
            <div className="flex flex-wrap gap-3">
              {rules!.map((r: any, i: number) => (
                <label key={r.duration_minutes} className="cursor-pointer">
                  <input type="radio" name="duree" value={r.duration_minutes} defaultChecked={rule ? rule.duration_minutes === r.duration_minutes : i === 0} className="peer sr-only" />
                  <span className="block border border-ink px-5 py-3.5 peer-checked:bg-ink peer-checked:text-paper">{r.duration_minutes} min · {euros(r.price_cents + coachPrice(r.duration_minutes))}</span>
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
          <p className="eyebrow text-mute"><span className="capitalize">{fmtDate(zonedToUtc(date, "12:00"))}</span> · {rule.duration_minutes} min · terrain + coach {euros(rule.price_cents + coachPrice(rule.duration_minutes))}</p>
          {!slots.length ? (
            <p className="mt-6 border border-line p-6 text-mute">Aucun créneau disponible ce jour-là pour {coach.display_name}.</p>
          ) : (
            <ul className="mt-6 flex flex-wrap gap-2">
              {slots.map((s) => (
                <li key={+s.start}>
                  <Link href={`/coaching/confirmer?coach=${coach.id}&terrain=${s.courtId}&debut=${encodeURIComponent(s.start.toISOString())}&duree=${rule.duration_minutes}`} className="block border border-ink px-4 py-3 text-sm transition-colors hover:bg-ink hover:text-paper">{fmtTime(s.start)}</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
