import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Flash, PageHeader } from "@/components/ui/admin-ui";
import { MediaTabs } from "@/components/ui/media-tabs";
import { SLOTS } from "@/lib/media-constants";
import { mediaUrl } from "@/lib/media";
import { SlotEditor } from "./slot-editor";

export const metadata: Metadata = { title: "Images des pages" };

export default async function SlotsPage({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const db = await createClient();
  const [{ data: assets }, { data: slots }] = await Promise.all([
    db.from("media_assets").select("id,path,alt_text").eq("published", true).order("created_at", { ascending: false }),
    db.from("media_slots").select("slot_key,asset_id,focal_dx,focal_dy,focal_mx,focal_my"),
  ]);
  const list = (assets ?? []).map((a) => ({ id: a.id as string, url: mediaUrl(a.path), alt: a.alt_text as string }));
  const bySlot = new Map((slots ?? []).map((s) => [s.slot_key as string, s]));

  return (
    <>
      <PageHeader title="Images des pages" description="Choisissez l'image principale de chaque page et réglez son cadrage séparément pour ordinateur et mobile. Sans image, la page garde son design par défaut." />
      <MediaTabs current="/admin/medias/emplacements" />
      <Flash ok={sp.ok} erreur={sp.erreur} />
      <div className="space-y-8">
        {SLOTS.map((s) => {
          const v = bySlot.get(s.key);
          return (
            <SlotEditor key={s.key} slotKey={s.key} label={s.label} hint={s.hint} assets={list}
              initial={{ assetId: (v?.asset_id as string | null) ?? null, dx: v?.focal_dx ?? 50, dy: v?.focal_dy ?? 50, mx: v?.focal_mx ?? 50, my: v?.focal_my ?? 50 }} />
          );
        })}
      </div>
    </>
  );
}
