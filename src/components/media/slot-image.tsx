import Image from "next/image";
import type { CSSProperties } from "react";
import type { SlotImage as Slot } from "@/lib/media";

/** Image plein cadre (le parent doit être `relative` et avoir une taille). Cadrage mobile / ordinateur géré par CSS. */
export function SlotImage({ slot, sizes = "100vw", priority = false }: { slot: Slot; sizes?: string; priority?: boolean }) {
  const style = { "--pos-m": slot.mobile, "--pos-d": slot.desktop } as CSSProperties;
  return <Image src={slot.url} alt={slot.alt} fill sizes={sizes} priority={priority} className="focal object-cover" style={style} />;
}
