import Link from "next/link";
import { PUBLIC_NAV, SITE } from "@/lib/site";

export function Header() {
  return (
    <header className="on-dark sticky top-0 z-40 border-b border-white/15 bg-ink text-paper">
      <div className="container-x flex h-16 items-center justify-between md:h-20">
        <Link href="/" className="font-display text-xl font-bold tracking-tightest md:text-2xl" aria-label={`${SITE.name} — accueil`}>
          NISSA<span className="font-light"> PADEL</span>
        </Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-8 lg:flex">
          {PUBLIC_NAV.slice(0, 6).map((l) => (
            <Link key={l.href} href={l.href} className="text-sm uppercase tracking-[0.12em] text-paper/70 transition-colors hover:text-paper">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link href="/connexion" className="px-3 py-2 text-sm uppercase tracking-[0.12em] text-paper/70 hover:text-paper">Connexion</Link>
          <Link href="/reservation" className="btn btn-light !px-5 !py-3">Réserver</Link>
        </div>

        {/* Menu mobile sans JavaScript */}
        <details className="group lg:hidden">
          <summary className="cursor-pointer list-none px-2 py-2 text-sm uppercase tracking-[0.16em]">
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Fermer</span>
          </summary>
          <div className="absolute inset-x-0 top-full border-t border-white/15 bg-ink">
            <nav aria-label="Navigation mobile" className="container-x flex flex-col py-4">
              {PUBLIC_NAV.map((l) => (
                <Link key={l.href} href={l.href} className="border-b border-white/10 py-4 font-display text-2xl">{l.label}</Link>
              ))}
              <div className="mt-6 flex gap-3">
                <Link href="/reservation" className="btn btn-light flex-1">Réserver</Link>
                <Link href="/connexion" className="btn btn-outline-light flex-1">Connexion</Link>
              </div>
            </nav>
          </div>
        </details>
      </div>
    </header>
  );
}
