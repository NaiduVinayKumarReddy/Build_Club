# BUILD CLUB — Architecture, Supabase & Deployment Guide

## 1. Technology Stack

- **Framework:** Next.js App Router (`16.x`), React (`19.x`), TypeScript (`5.x` strict mode)
- **Styling:** Tailwind CSS v4 + semantic CSS custom properties (`src/styles/globals.css`)
- **Typography:** `Archivo`, `DM Sans`, `IBM Plex Mono` via `next/font/google`
- **3D Scene:** Three.js + React Three Fiber + Drei (`src/components/3d/BuildObjectScene.tsx`), dynamically imported with `ssr: false`
- **Motion:** Motion for React (`Reveal`) + GSAP ScrollTrigger (`HomeScrollEffects`), respecting `prefers-reduced-motion`
- **Backend & Auth:** Supabase PostgreSQL, Supabase Auth, Row Level Security (`supabase/migrations/0001_initial_schema.sql`)
- **Validation:** Zod (`src/lib/validations/schemas.ts`) + per-IP sliding-window rate limiting (`src/lib/utilities/rate-limit.ts`)

---

## 2. Environment Variables

Copy `.env.example` to `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_DEMO_MODE=true
```

> **Security Note:** Never expose `SUPABASE_SERVICE_ROLE_KEY` in client components or `NEXT_PUBLIC_*` variables. It is used exclusively on the server in `src/lib/supabase/server.ts`.

---

## 3. Activating Production Supabase Backend

1. Create a new Supabase project.
2. Run `supabase/migrations/0001_initial_schema.sql` in the Supabase SQL Editor (or via `supabase db push`).
3. Optionally seed starter rows by running `supabase/seed/seed.sql`.
4. Create an administrator user in **Supabase Auth → Users**, then insert their email and `super_admin` role into `public.admin_roles`:
   ```sql
   insert into public.admin_roles (email, full_name, role, is_active)
   values ('coordinator@vishnu.edu.in', 'Club Lead', 'super_admin', true);
   ```
5. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` (or Vercel/hosting secrets) and set `NEXT_PUBLIC_DEMO_MODE=false`.

### Development / Demo Mode Behavior

When `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are unset, the application automatically enters **Development Demo Mode** (`src/lib/data/demo-store.ts`), persisting changes to `.next/buildclub-demo-store.json` and displaying an explicit demo-mode notice on form receipts and inside `/admin/*`.

---

## 4. Verification Commands

```bash
npm run typecheck
npm run lint
npm run build
npm run dev
```

---

## 5. Deployment Checklist

- Configure all 4 Supabase & Site URL environment variables in your hosting provider (Vercel / Cloudflare / Node server).
- Ensure `NEXT_PUBLIC_DEMO_MODE=false` in production.
- Verify Supabase Storage bucket policies if enabling direct media uploads from `/admin/gallery`.
- Replace all `[Placeholder: ...]` strings listed in `docs/CONTENT_GUIDE.md` via the Admin Dashboard or database.
