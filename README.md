# IMPRESSION — Pakistani Women's Fashion UAE

React + Vite storefront with an Express API (`server/app.js`). The API is deployed
as a Vercel Function (`api/index.js`) and persists data in Upstash Redis on Vercel.

## Run Locally

**Prerequisites:** Node.js 22+

1. Install dependencies: `npm install`
2. Run `npm run dev` (starts the Express API on port 3001 and Vite on port 3000).
   Locally, data is stored in `data/store.json` and `data/images/`.

## Deploy on Vercel

Vercel Functions do not have a persistent disk, so a Redis database is required in
production (local file storage would be lost / read-only and orders fail with
"Order storage is temporarily unavailable").

1. Push the repository to GitHub and import it in Vercel (Framework preset: Vite).
2. In the Vercel project, open **Storage** → **Create Database** → **Upstash for Redis**
   and choose the free plan. Connect it to the project (this adds
   `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, which the server reads
   automatically; Vercel KV names `KV_REST_API_URL` / `KV_REST_API_TOKEN` also work).
3. In **Settings → Environment Variables**, set `ADMIN_USERNAME` and `ADMIN_PASSWORD`
   for the admin dashboard (defaults are `admin` / `admin1122`).
4. Redeploy so the new environment variables are loaded.
5. Check `https://<your-domain>/api/health` — it should return `"storage":"redis"`.
