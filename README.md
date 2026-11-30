# LeeAutoX (`leeautox.com`)

**LeeAutoX** is a cross-border vehicle sourcing, auction brokerage, ocean freight logistics, and customs clearance platform connecting North American automotive markets (Canada & USA) with buyers and dealerships across West Africa (Nigeria & Ghana).

- **Website:** [https://leeautox.com](https://leeautox.com)
- **Canada Operations:** 109 Slan Ave, Scarborough, ON M1G 3B7, Canada (Corp. No. `1761065-3`)
- **Nigeria Hub (Lee Auto Lagos):** 5 Pepple Street, Ikeja, Lagos, Nigeria

---

## Key Features

- **Interactive Hero & Vehicle Showcase:** Studio-lit interactive vehicle preview with paint, wheel, drivetrain, and battery cutaway views alongside a live auction quick-search bar.
- **Live Copart & IAAI Auction Search:** Real-time North American auction search and lot detail pages (`/auction-search/`, `/auction-lot/`) powered by a server-side Express proxy (`/api/auction/*`) with automatic fallback demo data.
- **Verified Inventory & 360° Inspection:** Filterable catalog of Nigeria-landed and Canada/USA pre-order vehicles (`/inventory/`, `/vehicle/:id/`) featuring Cloudimage 360° exterior views, Panoee interior virtual tours, and a custom installment payment planner.
- **Nigeria Customs Duty Calculator:** Interactive landing-cost estimator (`/nigeria/import-duty-calculator/`) calculating CIF, import duty, port surcharges, ETLS, VAT, and clearing fees.
- **Regional Hubs, Guides & Blog:** Dedicated geo pages (Nigeria, Ghana, Canada), technical import guides, an Open Knowledge Format (`knowledge/`) catalog, and WordPress-synced insights (`/blog/`).
- **Reviews & Admin Portals:** Firestore-synced inventory and site settings, client review submission (`/review/`), review moderation (`/admin/reviews/`), and catalog management (`/bkend/`).

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router
- **3D & Interactive Media:** Three.js / React Three Fiber, Cloudimage 360° View, GSAP, Motion
- **Backend Proxy:** Express (`server.ts`) serving Vite middleware in development, static `dist/` in production, and the `/api/auction/*` relay
- **Data & Persistence:** Cloud Firestore & Firebase Auth (`src/firebase.ts`), Google Sheets review sync, and WordPress REST API content sync (`scripts/fetch-content.mjs`)

---

## Local Development

### Prerequisites

- Node.js 22+
- npm

### Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure environment variables (copy `.env.example` to `.env` and fill in values as needed):

   - `AUCTION_API_KEY` / `APIBARA_API_KEY` — Server-side key for the Apibara Vehicle Auction API proxy (`/api/auction/*`)
   - `VITE_AUCTION_PROXY_URL` — Optional external auction proxy URL (used for static deployments)
   - `VITE_ADMIN_PASSCODE` — Passcode for the `/bkend/` catalog admin portal
   - `VITE_GOOGLE_SHEETS_SCRIPT_URL` — Google Apps Script webhook URL for client reviews
   - `WP_API_URL` / `SITE_SLUG` — WordPress REST API source used by `scripts/fetch-content.mjs`

3. Start the development server on port `3000`:

   ```bash
   npm run dev
   ```

---

## Scripts

- `npm run dev` — Starts Express + Vite dev server (`tsx server.ts`) on `http://0.0.0.0:3000`
- `npm run build` — Runs `vite build` and executes `scripts/generate-static-routes.js` to pre-render SEO metadata, JSON-LD schema, `sitemap.xml`, and `robots.txt`
- `npm run lint` — Runs TypeScript type-checking (`tsc --noEmit`)
- `npm start` — Starts the production server (`node server.ts`)
- `node knowledge/scripts/validate-okf.cjs` — Validates the Open Knowledge Format (OKF) files under `knowledge/`

---

## Project Structure

```text
├── server.ts                  # Express server, Apibara auction relay & SPA hosting
├── src/
│   ├── components/            # UI sections, 360° viewer, Veyra car showcase, search widgets
│   ├── context/               # Inventory, Reviews, Auth, Theme, and SiteSettings providers
│   ├── data/                  # Initial inventory, auction filters, blog & SEO data
│   ├── pages/                 # Route views (Home, Inventory, Auction Search/Lot, Geo, Guides, Admin)
│   └── services/              # Auction relay client and WordPress content service
├── scripts/
│   ├── generate-static-routes.js  # Post-build static HTML SEO injector & sitemap generator
│   └── fetch-content.mjs          # WordPress post importer
└── knowledge/                 # LeeAutoX Open Knowledge Format (OKF) documentation graph
```
