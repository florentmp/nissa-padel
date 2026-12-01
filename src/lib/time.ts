export const TZ = "Europe/Paris";

function tzOffsetMs(d: Date) {
  const dtf = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const p = Object.fromEntries(dtf.formatToParts(d).map((x) => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - d.getTime();
}

/** Heure locale du club (YYYY-MM-DD + HH:MM) → instant UTC. */
export function zonedToUtc(date: string, time: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const o1 = tzOffsetMs(new Date(guess));
  let t = guess - o1;
  const o2 = tzOffsetMs(new Date(t));
  if (o2 !== o1) t = guess - o2;
  return new Date(t);
}

export const todayParis = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
export const addDays = (date: string, n: number) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
export const weekdayOf = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};

export const fmtDate = (d: Date | string) => new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(new Date(d));
export const fmtTime = (d: Date | string) => new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(d));
export const fmtDateTime = (d: Date | string) => `${fmtDate(d)} à ${fmtTime(d)}`;

/** Interprète un tstzrange renvoyé par PostgREST : ["2026-12-02 10:00:00+00","2026-12-02 11:30:00+00") */
export function parseRange(s: string): [Date, Date] | null {
  const m = String(s).match(/^[\[(]"?([^",]+)"?,"?([^",)\]]+)"?[\])]$/);
  if (!m) return null;
  const toDate = (x: string) => new Date(x.trim().replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00"));
  const a = toDate(m[1]);
  const b = toDate(m[2]);
  return isNaN(+a) || isNaN(+b) ? null : [a, b];
}

export const BOOKING_ERRORS: Record<string, string> = {
  creneau_indisponible: "Ce créneau vient d'être réservé par quelqu'un d'autre.",
  credits_insuffisants: "Crédits insuffisants.",
  hors_horaires: "Ce créneau est en dehors des horaires d'ouverture.",
  creneau_passe: "Ce créneau est déjà passé.",
  tarif_introuvable: "Aucun tarif pour cette durée.",
  terrain_introuvable: "Terrain introuvable.",
  terrain_ferme: "Ce terrain est fermé sur ce créneau.",
  non_authentifie: "Connectez-vous pour réserver.",
  delai_depasse: "Le délai d'annulation est dépassé.",
  annulation_impossible: "Cette réservation ne peut plus être annulée.",
  reservation_introuvable: "Réservation introuvable.",
  coach_introuvable: "Ce coach n'est pas disponible.",
  coach_sans_tarif: "Le tarif de ce coach n'est pas renseigné.",
};
export const frError = (msg: string | undefined, fallback = "Une erreur est survenue.") =>
  Object.entries(BOOKING_ERRORS).find(([k]) => msg?.includes(k))?.[1] ?? fallback;
