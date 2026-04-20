# Architectes — Gestion de Chantiers

PWA mobile-first pour le suivi financier de chantiers par phases.

---

## Stack

| Couche   | Technologie               |
|----------|---------------------------|
| Frontend | React 18 + Vite + TypeScript |
| Styling  | Tailwind CSS (Sora + DM Sans) |
| Backend  | Supabase (Postgres + Auth + Storage) |
| Offline  | Dexie (IndexedDB) + Workbox |
| PWA      | vite-plugin-pwa           |
| Deploy   | Vercel (frontend)         |

---

## Démarrage rapide

```bash
# 1. Installer les dépendances
npm install

# 2. Configurer Supabase
cp .env.example .env.local
# Remplir VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY

# 3. Initialiser la base de données
# → Copier le contenu de supabase/schema.sql dans l'éditeur SQL de Supabase

# 4. Créer le bucket de stockage
# → Supabase Dashboard > Storage > New bucket : "receipts" (public)

# 5. Lancer en développement
npm run dev
```

---

## Structure du projet

```
src/
├── types/          # Types TypeScript (Project, Phase, Transaction…)
├── lib/
│   ├── supabase.ts        # Client Supabase
│   ├── db.ts              # IndexedDB (Dexie) — offline queue
│   └── imageCompression.ts # Compression photos (300–500 KB)
├── services/
│   ├── auth.service.ts
│   ├── projects.service.ts
│   ├── phases.service.ts
│   ├── transactions.service.ts
│   └── storage.service.ts
├── store/
│   └── useStore.ts        # Zustand (état global + persistence)
├── hooks/
│   ├── useAuth.ts         # Gestion auth + redirect
│   └── useOfflineSync.ts  # Sync offline → Supabase
├── components/
│   ├── ui/                # Composants réutilisables
│   ├── layout/            # Header, BottomNav, AppLayout
│   ├── PhotoCapture.tsx   # Capture + compression photo
│   └── FinancialSummary.tsx
└── pages/
    ├── Login.tsx           # Connexion / inscription
    ├── Projects.tsx        # Liste des chantiers
    ├── ProjectDetail.tsx   # Phases d'un chantier
    ├── PhaseDetail.tsx     # Transactions d'une phase
    ├── AddTransaction.tsx  # Formulaire ajout transaction
    ├── ClientView.tsx      # Vue lecture seule (token)
    └── Settings.tsx        # Réglages + feature flags
```

---

## Base de données

### Tables principales

| Table              | Description                              |
|--------------------|------------------------------------------|
| `companies`        | Entreprises (architectes) — multi-tenant |
| `company_settings` | Feature flags + branding                 |
| `projects`         | Chantiers                                |
| `phases`           | 11 phases auto-créées par projet         |
| `transactions`     | Acomptes (income) et dépenses (expense)  |

### Phases prédéfinies

**Intérieur :** Carcasse · Lissage et plafond · Électricité · Revêtement · Menuiserie/Aluminium · Peinture

**Extérieur :** Terrassement · Piscine · Clôture · Garage · Jardinage

---

## Fonctionnalités

- **Multi-tenant** : RLS Supabase, isolation par `company_id`
- **Phases auto** : trigger SQL crée les 11 phases à la création de chaque projet
- **Photos** : compression automatique à ~450 KB, upload Supabase Storage, preview + lightbox
- **Offline** : IndexedDB (Dexie) + sync auto au retour de connexion
- **Vue client** : lien unique par projet (`/client/:token`), lecture seule
- **WhatsApp** : génération de message pré-rempli avec lien de suivi
- **Feature flags** : activer/désactiver photos, WhatsApp par entreprise
- **PWA iOS** : installable sur iPhone, `standalone`, safe areas

---

## Déploiement Vercel

```bash
# Build
npm run build

# Variables d'environnement Vercel :
# VITE_SUPABASE_URL
# VITE_SUPABASE_ANON_KEY
# VITE_APP_URL (ex: https://votre-app.vercel.app)
```

---

## Icônes PWA

Générez deux icônes PNG et placez-les dans `public/icons/` :
- `icon-192.png` (192×192)
- `icon-512.png` (512×512)

Outil recommandé : [RealFaviconGenerator](https://realfavicongenerator.net/)
