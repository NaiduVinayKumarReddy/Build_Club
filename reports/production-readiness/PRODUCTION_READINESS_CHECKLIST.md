# PRODUCTION READINESS CHECKLIST

- [x] **TypeScript (`tsc --noEmit`):** 0 errors
- [x] **ESLint (`eslint`):** 0 errors, 0 warnings
- [x] **Production Build (`next build`):** Compiled cleanly (`20` routes built)
- [x] **Unit Tests (`vitest run tests/unit`):** `8 / 8` passed
- [x] **API + MongoDB Integration (`vitest run tests/api`):** `5 / 5` passed against local `next start` + live MongoDB Atlas (test records cleaned up)
- [x] **Playwright E2E + Cross-Viewport + Accessibility (`playwright test`):** `5 / 5` passed (`16` viewport × theme checks, `12` axe-core WCAG 2.2 AA scans = `0` violations)
- [x] **Lighthouse Desktop:** Performance `99`, Accessibility `100`, Best Practices `100`, SEO `100`
- [x] **Lighthouse Mobile:** Performance `86`, Accessibility `100`, Best Practices `100`, SEO `100`
- [x] **Dependency Vulnerabilities (`npm audit`):** `0` known vulnerabilities
- [x] **Security Headers & Admin Protection:** Global HTTP headers configured; `/api/admin/*` returns `401` when unauthenticated; `/admin/**` set to `noindex`
- [x] **Domain Auth Boundary:** Google OAuth enforces `hd=vishnu.edu.in`, `email_verified`, and strict `@vishnu.edu.in` JWT checks
- [ ] **Manual Deployment Prerequisites:**
  - Configure Google Cloud Console Authorized Redirect URIs for production domain (`https://<domain>/api/auth/callback/google`) and run 1 live interactive `@vishnu.edu.in` OAuth login test
  - Provision production env vars (`MONGO_URI`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `JWT_SECRET`, `NEXT_PUBLIC_SITE_URL`) and rotate any credentials shared outside secret storage
