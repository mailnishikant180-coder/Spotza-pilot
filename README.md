# SPOTZA — Find Your Spot.

Smart parking marketplace frontend foundation built with React, TypeScript, Vite, and Tailwind CSS.

## Current Stage

**Structure 01 — Project Foundation**

This stage establishes the project architecture, brand styling system, environment variable separation, and modular routing namespaces without implementing marketplace features, authentication, or database connections.

## Tech Stack

- **React 19** + **TypeScript**
- **Vite**
- **Tailwind CSS v4**
- **React Router** (`react-router-dom`)

## Environment Configuration

Environment variables are strictly separated between public frontend variables (`VITE_*`) and server-side secrets:

- **Public Frontend (`VITE_*`)**: Safe for browser exposure (e.g., `VITE_APP_NAME`, `VITE_APP_ENV`, and future `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`).
- **Server-Side Secrets**: Kept strictly outside the `VITE_` prefix and never imported or referenced in browser code.

See `.env.example` for the documented template.

## Available Scripts

- `npm run dev` — Start the development server on port 3000
- `npm run build` — Build the production bundle into `dist/`
- `npm run preview` — Preview the production build locally
- `npm run typecheck` — Run TypeScript compiler checks (`tsc --noEmit`)
- `npm run lint` — Run TypeScript checks (`tsc --noEmit`)
