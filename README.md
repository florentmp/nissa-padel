# NISSA PADEL

Plateforme web du club de padel et pickleball de Nice : site public, réservation, espace membre, abonnements/crédits, événements, paiements et administration.

Stack : Next.js 15 (App Router) · TypeScript · Tailwind CSS 3 · Supabase · Stripe · Playwright.

## Démarrage

```bash
npm install
cp .env.example .env.local   # puis renseigner les variables
npm run dev                  # http://localhost:3000
npm run typecheck
npx playwright install chromium && npm run test:e2e
```

## Variables d'environnement

| Variable | Où la trouver | Exposition |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase > Project Settings > API | publique |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | idem | publique (protégée par RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | idem | **serveur uniquement** |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe > Développeurs > Clés API | publique |
| `STRIPE_SECRET_KEY` | idem | **serveur uniquement** |
| `STRIPE_WEBHOOK_SECRET` | Stripe > Webhooks | **serveur uniquement** |

Sans variables Supabase, `/compte` et `/admin` redirigent vers `/connexion` avec un message de configuration (aucune fonctionnalité n'est simulée).

## Architecture

```
src/
  app/
    (public)/   site public (accueil, club, réservation, événements, abonnements, coaching, actualités, contact)
    (auth)/     connexion, inscription + server actions (validation zod)
    (member)/compte/   espace membre (protégé : middleware + requireUser)
    (admin)/admin/     administration (protégée : middleware + requireAdmin côté serveur)
  components/   layout/ (header, footer, sidebar), ui/
  lib/          supabase/ (clients serveur et navigateur), auth.ts, site.ts (navigation, offres)
  middleware.ts protège /compte et /admin
tests/          tests Playwright
```

## État d'avancement

Fait : structure, layouts (public / membre / admin), page d'accueil, authentification Supabase (code prêt, à tester avec un vrai projet), protection des routes.

Pages marquées « Module en cours de développement » : toutes les autres (aucune fonctionnalité simulée).

À faire ensuite : 1) schéma SQL + RLS (profiles, courts, bookings avec contrainte d'exclusion anti-double réservation, credit_ledger, plans, events…) ; 2) tunnel de réservation ; 3) Stripe Checkout + webhook ; 4) crédits (écritures uniquement via fonctions serveur) ; 5) événements/listes d'attente ; 6) modules admin ; 7) journal d'audit ; 8) photos du club (`public/images/`).

Les offres Bronze/Gold/Platinum (`src/lib/site.ts`) sont indicatives, à confirmer avec le club.
