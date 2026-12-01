import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getGallery, getSlot } from "@/lib/media";
import { SlotImage } from "@/components/media/slot-image";
import { Gallery } from "@/components/media/gallery";
import { euros } from "@/lib/admin";

export const metadata: Metadata = { title: "Coaching" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const db = await createClient();
  const [hero, gallery, { data: coaches }] = await Promise.all([
    getSlot("coaching.hero"),
    getGallery("coaching"),
    db.from("coaches").select("id,display_name,bio,hourly_rate_cents").eq("active", true).order("display_name"),
  ]);
  return (
    <>
      <section className="on-dark relative isolate overflow-hidden bg-ink text-paper">
        {hero && (<><SlotImage slot={hero} priority /><div aria-hidden className="absolute inset-0 bg-ink/50" /></>)}
        <div className="container-x relative pb-12 pt-16 md:pb-16 md:pt-24">
          <p className="eyebrow text-paper/70">Coaching</p>
          <h1 className="mt-4 font-display text-5xl font-semibold leading-none tracking-tightest md:text-8xl">Coaching</h1>
        </div>
      </section>
      <section className="container-x py-12 md:py-16">
        <p className="max-w-xl text-lg text-mute">Réservez un cours avec un coach du club. Le terrain est réservé en même temps : le prix affiché comprend le terrain et le coach.</p>
        {!coaches?.length ? (
          <p className="mt-10 border border-line p-6 text-mute">Aucun coach n'est disponible pour le moment.</p>
        ) : (
          <ul className="mt-10 grid border-l border-t border-ink md:grid-cols-2">
            {coaches.map((c: any) => (
              <li key={c.id} className="flex flex-col justify-between gap-8 border-b border-r border-ink p-8 md:p-10">
                <div>
                  <h2 className="font-display text-4xl font-semibold tracking-tightest">{c.display_name}</h2>
                  {c.bio && <p className="mt-3 text-mute">{c.bio}</p>}
                  {c.hourly_rate_cents != null && <p className="mt-4 text-sm uppercase tracking-[0.12em]">Coach : {euros(c.hourly_rate_cents)} / heure</p>}
                </div>
                <Link href={`/coaching/reserver?coach=${c.id}`} className="btn btn-dark self-start">Réserver un cours</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Gallery title="Coaching" items={gallery ?? []} />
    </>
  );
}
