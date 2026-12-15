# EduMind AI+

EduMind AI+ is a React/Vite learning platform backed by a FastAPI API. The frontend is deployed to Cloudflare Workers Static Assets; the API is deployed separately to Render. Supabase provides authentication, PostgreSQL, and private exam-file storage. NVIDIA NIM is the primary tutor model and Gemini is the fallback.

## Deploy prerequisites

- A Supabase project with migrations `001` through `006` applied, in order, from `backend/migrations/`.
- A private Supabase Storage bucket named `exam-submissions` (migration `004` creates policies for this bucket; create the bucket if it does not exist).
- Render environment values described in `backend/.env.example`.
- Cloudflare Workers secrets/variables for the frontend build: `VITE_API_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- NVIDIA and/or Gemini API credentials. Configure both for automatic provider fallback.

Never use Supabase Secret/service-role keys, NVIDIA keys, or Gemini keys as `VITE_*` variables.

## Deploy the API to Render

1. Create a Render Blueprint from this repository and use `render.yaml`, or create a Python web service with root directory `backend`.
2. Set the environment variables marked `sync: false` in the Render dashboard. Set `FRONTEND_URL` to the exact deployed Cloudflare site origin (no path).
3. Deploy and confirm `https://<your-render-service>/health` responds with `status: ok`.
4. Set `VITE_API_URL` to `https://<your-render-service>/api/v1` for the frontend build.

The Render build installs Tesseract OCR for scanned exam uploads. Deployments need outbound HTTPS access to Supabase and the configured AI providers.

## Deploy the frontend to Cloudflare

1. Install dependencies with `npm ci`.
2. Configure the three `VITE_*` build variables above in the Cloudflare Workers build environment. These values are embedded in the public frontend bundle; only use the Supabase publishable key there.
3. In the Cloudflare Worker settings, use repository root `/` and deploy command `npx wrangler deploy`. The Wrangler config runs `npm run build` before deployment and serves the generated `dist` directory as Worker static assets. Leave the Workers Builds build command blank when using this Wrangler build hook; if you set it to `npm run build`, remove the `build` block from `wrangler.jsonc` to avoid building twice.
4. Add the final Cloudflare site origin to Render's `FRONTEND_URL`, then redeploy the API if needed.

`worker/index.js` serves the Vite single-page app and adds security headers. The API remains on Render. R2 support is optional and is not used for the current exam upload flow. Migration `005` enables shared Postgres rate limits, and migration `006` provisions profiles for Google OAuth users. Apply all migrations before using the API.

## Local development

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

For the API, follow [backend/README.md](backend/README.md). Do not commit `.env`, `.env.local`, or `backend/.env`.

## Enable Google sign-in

1. In Google Cloud, create an OAuth client with application type **Web application**. Add `http://localhost:5173` as an authorized JavaScript origin.
2. In Supabase Authentication provider settings, enable Google, enter the Google client ID and secret, and copy the callback URL shown there.
3. Add that copied Supabase callback URL to the Google OAuth client's **Authorized redirect URIs**.
4. In Supabase URL configuration, set the local site URL to `http://localhost:5173` and allow `http://localhost:5173/**`. Add the deployed site origin to the allow list when deploying.
5. Apply migration `006_oauth_profile_bootstrap.sql`, then use **Continue with Google** from the login page. New OAuth accounts receive a student profile automatically.

Keep the Google client secret in Supabase only. The browser uses the Supabase publishable key from `.env.local`.

## Project checks

```powershell
npm run lint
npm run build
Set-Location backend
python -m pytest
```
