import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Paiement", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  const ok = (await searchParams).statut === "ok";
  return (
    <div className="container-x py-16 md:py-24">
      <p className="eyebrow text-mute">Paiement</p>
      <h1 className="mt-4 font-display text-4xl font-semibold tracking-tightest md:text-6xl">{ok ? "Paiement reçu" : "Paiement annulé"}</h1>
      <p className="mt-6 max-w-xl text-mute">
        {ok
          ? "Merci. Votre paiement est confirmé par notre banque en quelques secondes : vos crédits ou votre réservation apparaissent alors dans votre espace. Si rien n'apparaît après une minute, actualisez la page."
          : "Aucun montant n'a été débité. Vous pouvez recommencer quand vous voulez."}
      </p>
      <div className="mt-8 flex flex-wrap gap-4">
        <Link href="/compte" className="btn btn-dark">Mon espace</Link>
        <Link href={ok ? "/compte/paiements" : "/abonnements"} className="btn btn-outline">{ok ? "Mes paiements" : "Voir les abonnements"}</Link>
      </div>
    </div>
  );
}
