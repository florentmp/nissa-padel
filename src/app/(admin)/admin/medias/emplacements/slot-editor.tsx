"use client";

import { useState } from "react";
import { setSlot } from "../actions";

type Asset = { id: string; url: string; alt: string };
type Initial = { assetId: string | null; dx: number; dy: number; mx: number; my: number };

function Slider({ label, name, value, onChange }: { label: string; name: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block text-sm">
      <span className="label">{label} : {value} %</span>
      <input type="range" min={0} max={100} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-black" />
      <input type="hidden" name={name} value={value} />
    </label>
  );
}

export function SlotEditor({ slotKey, label, hint, assets, initial }: { slotKey: string; label: string; hint: string; assets: Asset[]; initial: Initial }) {
  const [assetId, setAssetId] = useState<string | null>(initial.assetId);
  const [dx, setDx] = useState(initial.dx);
  const [dy, setDy] = useState(initial.dy);
  const [mx, setMx] = useState(initial.mx);
  const [my, setMy] = useState(initial.my);
  const asset = assets.find((a) => a.id === assetId);

  return (
    <form action={setSlot} className="border border-line p-6">
      <input type="hidden" name="slot_key" value={slotKey} />
      <input type="hidden" name="asset_id" value={assetId ?? ""} />
      <h3 className="font-display text-2xl font-semibold tracking-tighter">{label}</h3>
      <p className="mt-1 text-sm text-mute">{hint}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div>
          <p className="label">Aperçu ordinateur</p>
          <div className="relative aspect-video overflow-hidden bg-smoke">
            {asset ? <img src={asset.url} alt={asset.alt} className="h-full w-full object-cover" style={{ objectPosition: `${dx}% ${dy}%` }} /> : <span className="absolute inset-0 grid place-items-center text-sm text-mute">Design par défaut (aucune image)</span>}
          </div>
        </div>
        <div>
          <p className="label">Aperçu mobile</p>
          <div className="relative mx-auto aspect-[9/16] max-w-[160px] overflow-hidden bg-smoke lg:max-w-none">
            {asset && <img src={asset.url} alt="" className="h-full w-full object-cover" style={{ objectPosition: `${mx}% ${my}%` }} />}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="space-y-3"><p className="eyebrow">Cadrage ordinateur</p><Slider label="Horizontal" name="dx" value={dx} onChange={setDx} /><Slider label="Vertical" name="dy" value={dy} onChange={setDy} /></div>
        <div className="space-y-3"><p className="eyebrow">Cadrage mobile</p><Slider label="Horizontal" name="mx" value={mx} onChange={setMx} /><Slider label="Vertical" name="my" value={my} onChange={setMy} /></div>
      </div>

      <details className="mt-6 border-t border-line pt-4">
        <summary className="cursor-pointer text-sm uppercase tracking-[0.12em]">Choisir la photo ({assets.length} publiée{assets.length > 1 ? "s" : ""})</summary>
        {assets.length === 0 ? (
          <p className="mt-4 text-sm text-mute">Aucune photo publiée. Importez-en une dans la bibliothèque.</p>
        ) : (
          <ul className="mt-4 grid max-h-96 grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4 lg:grid-cols-6">
            {assets.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => setAssetId(a.id)} aria-pressed={a.id === assetId} className={`block w-full border-2 ${a.id === assetId ? "border-ink" : "border-transparent"}`}>
                  <img src={a.url} alt={a.alt} loading="lazy" className="aspect-square w-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </details>

      <div className="mt-6 flex flex-wrap gap-3">
        <button className="btn btn-dark !py-3">Enregistrer</button>
        {initial.assetId && <button name="clear" value="1" className="btn btn-outline !py-3">Retirer l'image</button>}
      </div>
    </form>
  );
}
