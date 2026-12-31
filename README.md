# Kerala Cal AI · കേരള കാൽ AI

A mobile-first Progressive Web App for tracking everyday Kerala meals and household portions, with bilingual Malayalam + English food search, oil-aware server-side macro calculations, editable daily targets, and a Gemini-ready photo-estimation API contract.

## Setup in PowerShell

1. Create a `.env` file in the project root with your PostgreSQL connection string:

```powershell
Set-Content -Path .env -Value 'DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/app_db"' -Encoding utf8
```

For Neon or Supabase, replace the connection string with your provider's pooled PostgreSQL URL. Both providers are supported by `src/db/index.ts` and `drizzle.config.ts`.

2. Install dependencies:

```powershell
npm install
```

3. Push the Drizzle schema:

```powershell
npx drizzle-kit push
```

4. Seed 34 authentic Kerala foods, default goals, and four sample diary entries:

```powershell
npx tsx src/db/seed.ts
```

5. Verify TypeScript and production build:

```powershell
npx tsc --noEmit
npm run build
```

6. Run locally:

```powershell
npm run dev
```

## Key Endpoints

- `GET /api/foods?q=&category=` — Case-insensitive Malayalam + English search
- `GET /api/logs?date=YYYY-MM-DD` — Scoped daily diary
- `POST /api/logs` — Creates a food or custom log and calculates macros server-side
- `PATCH /api/logs/[id]` — Recalculates macros after portion, oil, or meal-slot changes
- `DELETE /api/logs/[id]` — Deletes a diary entry
- `GET /api/goals` / `PUT /api/goals` — Reads and updates daily targets
- `POST /api/estimate-photo` — Multipart image or JSON hint; returns typed `PhotoEstimateResult`

## Gemini Vision Integration Point

`src/lib/types.ts` defines `PhotoEstimateResult`, and `src/app/api/estimate-photo/route.ts` validates the uploaded image before delegating to `src/lib/photo-estimator.ts`. Replace `buildPhotoEstimate` with a Gemini Vision call that returns the same typed object; `PhotoScanSheet.tsx` needs no UI refactor.

## Disclaimer

Kerala Cal AI is for general informational food tracking only and is not medical advice. Consult a doctor or registered dietitian for diabetes, kidney disease, cardiac conditions, or medically prescribed nutrition plans.
