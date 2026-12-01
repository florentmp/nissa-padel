import type { Metadata } from "next";
import { getGallery, getSlot } from "@/lib/media";
import { SlotImage } from "@/components/media/slot-image";
import { Gallery } from "@/components/media/gallery";
import { StubPage } from "@/components/ui/stub-page";

type Props = { eyebrow: string; title: string; description: string; heroSlot: string; galleries?: { name: string; title: string }[] };

/** Page publique : bandeau photo (géré en administration) + galeries rattachées à la page. */
export async function PublicPage({ eyebrow, title, description, heroSlot, galleries = [] }: Props) {
  const [hero, ...lists] = await Promise.all([getSlot(heroSlot), ...galleries.map((g) => getGallery(g.name))]);
  return (
    <>
      {hero ? (
        <section className="on-dark relative isolate overflow-hidden bg-ink text-paper">
          <SlotImage slot={hero} priority />
          <div aria-hidden className="absolute inset-0 bg-ink/50" />
          <div className="container-x relative flex min-h-[46svh] flex-col justify-end pb-12 pt-32">
            <p className="eyebrow text-paper/70">{eyebrow}</p>
            <h1 className="mt-4 font-display text-5xl font-semibold leading-none tracking-tightest md:text-8xl">{title}</h1>
          </div>
        </section>
      ) : null}
      <div className="container-x">
        {hero ? (
          <section className="py-12 md:py-16">
            <p className="max-w-xl text-lg text-mute">{description}</p>
            <p className="mt-10 inline-block border border-ink px-4 py-2 text-xs font-medium uppercase tracking-[0.16em]">
              Module en cours de développement — pas encore opérationnel
            </p>
          </section>
        ) : (
          <StubPage eyebrow={eyebrow} title={title} description={description} />
        )}
      </div>
      {galleries.map((g, i) => (
        <Gallery key={g.name} title={g.title} items={lists[i] ?? []} />
      ))}
    </>
  );
}

export type { Metadata };
