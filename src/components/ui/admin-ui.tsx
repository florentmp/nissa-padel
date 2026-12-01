export function PageHeader({ title, description, eyebrow = "Administration" }: { title: string; description?: string; eyebrow?: string }) {
  return (
    <header className="mb-10 border-b border-line pb-8">
      <p className="eyebrow text-mute">{eyebrow}</p>
      <h1 className="mt-3 font-display text-4xl font-semibold leading-none tracking-tighter md:text-5xl">{title}</h1>
      {description && <p className="mt-4 max-w-2xl text-mute">{description}</p>}
    </header>
  );
}

export function Flash({ ok, erreur }: { ok?: string; erreur?: string }) {
  if (!ok && !erreur) return null;
  return (
    <p role={erreur ? "alert" : "status"} className={`mb-8 border border-ink p-4 text-sm ${erreur ? "bg-ink text-paper" : ""}`}>
      {erreur ?? ok}
    </p>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-12">
      <h2 className="eyebrow mb-4">{title}</h2>
      {children}
    </section>
  );
}
