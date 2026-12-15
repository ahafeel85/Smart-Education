# Deployment status

## Architecture

- Frontend: React 19 and Vite, deployed as Cloudflare Workers Static Assets.
- API: FastAPI on Render.
- Data/auth/storage: Supabase PostgreSQL, Auth, and private Storage.
- AI tutor: NVIDIA NIM primary and Google Gemini fallback.

## Deployment checklist

- [ ] Apply `backend/migrations/001_initial_schema.sql` through `006_oauth_profile_bootstrap.sql` in numeric order.
- [ ] Create the private `exam-submissions` Supabase Storage bucket.
- [ ] Set Render environment variables from `backend/.env.example`; set `FRONTEND_URL` to the deployed frontend origin.
- [ ] Deploy the API and confirm `/health` returns `status: ok`.
- [ ] Set Cloudflare build variables `VITE_API_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- [ ] Build and deploy the Worker; confirm login, API calls, and exam upload against the deployed services.

Do not put backend Secret/service-role keys or AI provider keys in frontend variables. Cloudflare R2 configuration is optional; exam uploads currently use Supabase Storage.

## Access control and request limiting

The frontend gates student, teacher, and admin pages by the authenticated profile role; the backend remains the authorization boundary. API rate limits use atomic Postgres RPC counters shared across Render instances. Migration `006` creates student profiles for new Google sign-ins and backfills existing OAuth users. If Supabase is unreachable or migration `005` is missing, API routes return a service-unavailable error instead of bypassing the limit.
