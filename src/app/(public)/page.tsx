import Link from "next/link";
import { PLANS } from "@/lib/site";
import { getSlot } from "@/lib/media";
import { SlotImage } from "@/components/media/slot-image";

function CourtLines() {
  // Tracé de terrain (proportions 10 x 20), traits fins constants, sans déformation.
  const common = { vectorEffect: "non-scaling-stroke" as const };
  return (
    <svg aria-hidden viewBox="0 0 100 200" preserveAspectRatio="xMidYMid meet" className="absolute inset-y-6 right-[6%] hidden h-[calc(100%-3rem)] w-auto text-white/25 md:block" fill="none" stroke="currentColor" strokeWidth="1">
      <rect x="2" y="2" width="96" height="196" {...common} />
      <line x1="2" y1="100" x2="98" y2="100" {...common} />
      <line x1="2" y1="45" x2="98" y2="45" {...common} />
      <line x1="2" y1="155" x2="98" y2="155" {...common} />
      <line x1="50" y1="45" x2="50" y2="155" {...common} />
    </svg>
  );
}

export default async function HomePage() {
  const [hero, padel, pickle] = await Promise.all([getSlot("home.hero"), getSlot("home.padel"), getSlot("home.pickleball")]);
  return (
    <>
      {/* HERO — remplacer par une photo du club : public/images/hero.jpg */}
      <section className="on-dark relative isolate overflow-hidden bg-ink text-paper">
        {hero ? (
          <>
            <SlotImage slot={hero} priority />
            <div aria-hidden className="absolute inset-0 bg-ink/50" />
          </>
        ) : (
          <CourtLines />
        )}
        <div className="container-x relative flex min-h-[78svh] flex-col justify-end pb-14 pt-24 md:pb-20">
          <p className="eyebrow mb-6 text-paper/60">Padel · Pickleball · Nice</p>
          <h1 className="font-display text-[clamp(3.5rem,13vw,11rem)] font-bold leading-[0.85] tracking-tightest">
            Le jeu,<br />sans détour.
          </h1>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row md:mt-14">
            <Link href="/reservation" className="btn btn-light">Réserver un terrain</Link>
            <Link href="/abonnements" className="btn btn-outline-light">Voir les abonnements</Link>
          </div>
        </div>
      </section>

      {/* ACTIVITÉS */}
      <section className="border-b border-line">
        <div className="container-x grid md:grid-cols-2">
          {[
            { t: "Padel", d: "Réservez un terrain en quelques clics, seul ou à plusieurs.", img: padel },
            { t: "Pickleball", d: "Une autre façon de jouer, accessible dès la première séance.", img: pickle },
          ].map((a, i) => (
            <Link key={a.t} href={`/reservation?activite=${a.t.toLowerCase()}`} className={`group flex min-h-[320px] flex-col justify-between py-10 md:py-14 ${i === 0 ? "md:border-r md:border-line md:pr-12" : "border-t border-line md:border-t-0 md:pl-12"}`}>
              <span className="eyebrow text-mute">0{i + 1}</span>
              {a.img && (
                <div className="relative my-8 aspect-[4/3] overflow-hidden bg-smoke">
                  <SlotImage slot={a.img} sizes="(min-width:768px) 50vw, 100vw" />
                </div>
              )}
              <div>
                <h2 className="font-display text-6xl font-semibold tracking-tightest md:text-8xl">{a.t}</h2>
                <p className="mt-4 max-w-sm text-mute">{a.d}</p>
                <span className="mt-8 inline-block border-b border-ink pb-1 text-sm uppercase tracking-[0.14em] transition-all group-hover:pr-4">Réserver →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ABONNEMENTS */}
      <section className="py-20 md:py-32">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="eyebrow text-mute">Abonnements</p>
              <h2 className="mt-4 max-w-2xl font-display text-4xl font-semibold leading-none tracking-tighter md:text-6xl">Rechargez, jouez plus.</h2>
            </div>
            <p className="max-w-sm text-mute">Chaque offre crédite votre compte d'un montant supérieur à votre paiement. Offres indicatives, à confirmer avec le club.</p>
          </div>
          <div className="mt-14 grid border-l border-t border-ink md:grid-cols-3">
            {PLANS.map((p) => (
              <div key={p.name} className="flex flex-col border-b border-r border-ink p-8 md:p-10">
                <p className="eyebrow">{p.name}</p>
                <p className="mt-10 font-display text-6xl font-semibold tracking-tightest">{p.pay} €</p>
                <p className="mt-2 text-mute">Crédit de <span className="font-semibold text-ink">{p.credit} €</span></p>
                <p className="mt-1 text-sm text-mute">+{p.credit - p.pay} € offerts</p>
              </div>
            ))}
          </div>
          <Link href="/abonnements" className="btn btn-dark mt-10">Découvrir les offres</Link>
        </div>
      </section>

      {/* ÉVÉNEMENTS + COACHING */}
      <section className="on-dark bg-ink text-paper">
        <div className="container-x grid md:grid-cols-2">
          <Link href="/evenements" className="group border-b border-white/15 py-14 md:border-b-0 md:border-r md:py-24 md:pr-12">
            <p className="eyebrow text-paper/50">Compétition</p>
            <h2 className="mt-4 font-display text-5xl font-semibold tracking-tightest md:text-7xl">Événements<br />& tournois</h2>
            <span className="mt-8 inline-block border-b border-paper pb-1 text-sm uppercase tracking-[0.14em] transition-all group-hover:pr-4">Voir le calendrier →</span>
          </Link>
          <Link href="/coaching" className="group py-14 md:py-24 md:pl-12">
            <p className="eyebrow text-paper/50">Progression</p>
            <h2 className="mt-4 font-display text-5xl font-semibold tracking-tightest md:text-7xl">Coaching</h2>
            <span className="mt-8 inline-block border-b border-paper pb-1 text-sm uppercase tracking-[0.14em] transition-all group-hover:pr-4">Rencontrer les coachs →</span>
          </Link>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 md:py-32">
        <div className="container-x text-center">
          <h2 className="mx-auto max-w-3xl font-display text-5xl font-semibold leading-[0.95] tracking-tightest md:text-8xl">Votre terrain vous attend.</h2>
          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
            <Link href="/reservation" className="btn btn-dark">Réserver</Link>
            <Link href="/inscription" className="btn btn-outline">Créer un compte</Link>
          </div>
        </div>
      </section>
    </>
  );
}
