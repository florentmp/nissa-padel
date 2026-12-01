import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh md:grid-cols-2">
      <aside className="on-dark relative hidden flex-col justify-between bg-ink p-12 text-paper md:flex">
        <Link href="/" className="font-display text-2xl font-bold tracking-tightest">NISSA<span className="font-light"> PADEL</span></Link>
        <p className="font-display text-6xl font-semibold leading-[0.9] tracking-tightest">Votre espace<br />de jeu.</p>
      </aside>
      <main className="flex items-center px-6 py-16 md:px-16">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
