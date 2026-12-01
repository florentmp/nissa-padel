import Link from "next/link";
import { PUBLIC_NAV } from "@/lib/site";

export function Footer() {
  return (
    <footer className="on-dark bg-ink text-paper">
      <div className="container-x grid gap-12 py-16 md:grid-cols-[2fr_1fr_1fr] md:py-24">
        <div>
          <p className="font-display text-5xl font-bold leading-[0.9] tracking-tightest md:text-7xl">NISSA<br />PADEL</p>
          <p className="mt-6 max-w-sm text-paper/60">Padel et pickleball à Nice.</p>
        </div>
        <nav aria-label="Pied de page">
          <p className="eyebrow mb-5 text-paper/50">Navigation</p>
          <ul className="space-y-3">
            {PUBLIC_NAV.map((l) => (
              <li key={l.href}><Link href={l.href} className="text-paper/80 hover:text-paper">{l.label}</Link></li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="eyebrow mb-5 text-paper/50">Espace membre</p>
          <ul className="space-y-3">
            <li><Link href="/connexion" className="text-paper/80 hover:text-paper">Connexion</Link></li>
            <li><Link href="/inscription" className="text-paper/80 hover:text-paper">Créer un compte</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="container-x flex flex-col gap-2 py-6 text-xs text-paper/50 md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} NISSA PADEL</p>
          <p>Mentions légales et CGV : à compléter avec le club</p>
        </div>
      </div>
    </footer>
  );
}
