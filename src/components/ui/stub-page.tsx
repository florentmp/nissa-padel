export function StubPage({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <section className="py-12 md:py-16">
      <p className="eyebrow text-mute">{eyebrow}</p>
      <h1 className="mt-4 font-display text-4xl font-semibold leading-none tracking-tighter md:text-6xl">{title}</h1>
      <p className="mt-6 max-w-xl text-lg text-mute">{description}</p>
      <p className="mt-10 inline-block border border-ink px-4 py-2 text-xs font-medium uppercase tracking-[0.16em]">
        Module en cours de développement — pas encore opérationnel
      </p>
    </section>
  );
}
