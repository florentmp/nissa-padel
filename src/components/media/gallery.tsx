import Image from "next/image";
import type { GalleryImage } from "@/lib/media";

export function Gallery({ title, items }: { title?: string; items: GalleryImage[] }) {
  if (!items.length) return null;
  return (
    <section className="container-x py-16 md:py-24">
      {title && <h2 className="mb-8 font-display text-3xl font-semibold tracking-tighter md:text-5xl">{title}</h2>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => (
          <figure key={i.id}>
            <div className="relative aspect-[4/3] overflow-hidden bg-smoke">
              <Image src={i.url} alt={i.alt} fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover" />
            </div>
            {i.caption && <figcaption className="mt-2 text-sm text-mute">{i.caption}</figcaption>}
          </figure>
        ))}
      </div>
    </section>
  );
}
