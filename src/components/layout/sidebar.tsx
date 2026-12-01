import Link from "next/link";
import { signOut } from "@/app/(auth)/actions";

type Item = { href: string; label: string };

export function PanelShell({ title, nav, children }: { title: string; nav: Item[]; children: React.ReactNode }) {
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[280px_1fr]">
      <aside className="on-dark bg-ink text-paper lg:sticky lg:top-0 lg:h-svh lg:overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/15 px-6 py-5">
          <Link href="/" className="font-display text-lg font-bold tracking-tightest">NISSA<span className="font-light"> PADEL</span></Link>
          <span className="eyebrow text-paper/50">{title}</span>
        </div>
        <nav aria-label={title} className="flex gap-1 overflow-x-auto px-3 py-3 lg:flex-col lg:overflow-visible lg:py-6">
          {nav.map((i) => (
            <Link key={i.href} href={i.href} className="whitespace-nowrap px-3 py-2.5 text-sm text-paper/70 transition-colors hover:bg-white/10 hover:text-paper">{i.label}</Link>
          ))}
        </nav>
        <form action={signOut} className="hidden border-t border-white/15 p-6 lg:block">
          <button className="text-sm uppercase tracking-[0.14em] text-paper/60 hover:text-paper">Déconnexion</button>
        </form>
      </aside>
      <main className="px-6 py-8 md:px-12 md:py-12">{children}</main>
    </div>
  );
}
