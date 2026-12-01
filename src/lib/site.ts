export const SITE = { name: "NISSA PADEL", city: "Nice" };

export const PUBLIC_NAV = [
  { href: "/le-club", label: "Le club" },
  { href: "/reservation", label: "Réservation" },
  { href: "/evenements", label: "Événements" },
  { href: "/abonnements", label: "Abonnements" },
  { href: "/coaching", label: "Coaching" },
  { href: "/actualites", label: "Actualités" },
  { href: "/contact", label: "Contact" },
];

export const MEMBER_NAV = [
  { href: "/compte", label: "Tableau de bord" },
  { href: "/compte/reservations/nouvelle", label: "Nouvelle réservation" },
  { href: "/compte/reservations", label: "Mes réservations" },
  { href: "/compte/credits", label: "Mes crédits" },
  { href: "/compte/abonnements", label: "Mes abonnements" },
  { href: "/compte/evenements", label: "Mes événements" },
  { href: "/compte/paiements", label: "Mes paiements" },
  { href: "/compte/factures", label: "Mes factures" },
  { href: "/compte/videos", label: "Vidéos et replays" },
  { href: "/compte/profil", label: "Mon profil" },
];

export const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/clients", label: "Clients" },
  { href: "/admin/terrains", label: "Terrains" },
  { href: "/admin/reservations", label: "Réservations" },
  { href: "/admin/disponibilites", label: "Disponibilités" },
  { href: "/admin/evenements", label: "Événements" },
  { href: "/admin/tournois", label: "Tournois" },
  { href: "/admin/abonnements", label: "Abonnements" },
  { href: "/admin/credits", label: "Crédits" },
  { href: "/admin/paiements", label: "Paiements" },
  { href: "/admin/remboursements", label: "Remboursements" },
  { href: "/admin/coachs", label: "Coachs" },
  { href: "/admin/actualites", label: "Actualités" },
  { href: "/admin/medias", label: "Médias" },
  { href: "/admin/horaires", label: "Horaires" },
  { href: "/admin/tarifs", label: "Tarifs" },
  { href: "/admin/administrateurs", label: "Administrateurs" },
  { href: "/admin/statistiques", label: "Statistiques" },
];

/** Offres initiales — à confirmer avec le club, modifiables ensuite depuis l'administration. */
export const PLANS = [
  { name: "Bronze", pay: 100, credit: 110 },
  { name: "Gold", pay: 200, credit: 225 },
  { name: "Platinum", pay: 400, credit: 480 },
];
