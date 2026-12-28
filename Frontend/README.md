# NETFLY frontend

NETFLY is a responsive React app for browsing the catalog, managing profiles
and a watchlist, choosing a subscription, and playing movies or series.

## Run locally

1. Start the backend from `Backend`:

   ```powershell
   npm install
   npm run dev
   ```

2. In another terminal, start the frontend from `Frontend`:

   ```powershell
   npm install
   npm run dev
   ```

3. Open `http://localhost:3000`. The Vite dev server proxies `/api` requests
   to `http://localhost:5000`. Set `VITE_API_URL` in a local `.env` file if
   the API is hosted elsewhere; see `.env.example`.

Browse and search TMDB movies, view their details, and watch available trailers
without signing in. Sign in for NETFLY's private catalog, profiles, watchlist,
history, and playback features. If the private catalog is empty, seed the
backend demo content with `npm run seed` from `Backend`.
Admins use the same sign-in page; the account role controls access to Content
Studio.

Movie discovery uses the TMDB API. Set `TMDB_API_KEY` in `Backend/.env` with
your TMDB v3 API key and restart the backend. Movie details and available
official trailers open inside NETFLY. TMDB does not provide full movie streams;
playback is only available for titles with a configured, licensed media source.

## Deploy

### Backend on Render

The repository includes a Render Blueprint in `render.yaml`. In Render, choose
**New → Blueprint Instance**, connect this repository, and select `main`.
Render uses `Backend` as the service root, runs `npm ci` and `npm start`, and
checks `/health`.

Create or reuse a MongoDB Atlas cluster, create a database user, and allow the
Render service to connect to the cluster. In the Render service's environment
settings, fill in:

- `MONGO_URI`: the Atlas connection string for the app database
- `TMDB_API_KEY`: the TMDB v3 API key
- `CLIENT_URL`: the exact Netlify site origin, with no trailing slash
- `BASE_URL`: the public Render service URL, with no trailing slash

Render generates `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `STREAM_SECRET`.
`NODE_ENV` is set to `production` by the Blueprint. Do not set `PORT`; Render
provides it. Once deployed, `https://<render-service-url>/health` should return
`success: true`.

### Frontend on Netlify

For Git-based deploys, connect the repository; `netlify.toml` builds the
`Frontend` directory and publishes `dist`. For manual drag-and-drop deploys,
run `npm install` and `npm run build` inside `Frontend`, then upload
`Frontend/dist` (not the repository root or `Frontend` source folder).

Set Netlify's `VITE_API_URL` build variable to
`https://<render-service-url>/api/v1`, then trigger a new deploy. If using
manual deploys, rebuild the frontend after setting this variable. Keep the
backend's `CLIENT_URL` equal to the Netlify site's exact origin so browser API
requests pass CORS checks.

## Checks

```powershell
npm run lint
npm run build
```
