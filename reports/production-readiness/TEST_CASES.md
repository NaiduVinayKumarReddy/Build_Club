# EXECUTED TEST CASES MATRIX

## 1. Unit Tests (`npm run test:unit` -> `tests/unit/auth-and-security.test.ts`)
| ID | Test Case | Status | Duration | Notes |
|---|---|---|---|---|
| UT-01 | Reject non-`@vishnu.edu.in`, subdomain-spoofed, empty local-part, and mismatched `hd` emails | Passed | 5ms | 10 domain cases |
| UT-02 | Sign & verify HS256 member JWT via `jose` | Passed | 18ms | Valid claims + issuer/audience check |
| UT-03 | Reject tampered JWT signatures and forged non-`@vishnu.edu.in` payloads | Passed | 3ms | Fail-closed validation |
| UT-04 | Verify HMAC admin demo token sign & reject forged tokens | Passed | 2ms | Timing-safe comparison |
| UT-05 | Verify primary nav visibility (`Home, About, Events, Team, Gallery`) while unready sections remain flagged `false` | Passed | 1ms | Launch config parity |
| UT-06 | Membership Zod schema accepts valid input & rejects invalid fields/URLs | Passed | 17ms | Matches server/client rules |
| UT-07 | Contact & event registration Zod validation | Passed | 4ms | Boundary validation |
| UT-08 | IP rate limiter allows up to limit and returns retry window afterward | Passed | 1ms | Sliding window guard |

## 2. Live API, Security & MongoDB Integration (`npm run test:api` -> `tests/api/api-and-db.test.ts`)
| ID | Test Case | Status | Duration | Notes |
|---|---|---|---|---|
| API-01 | Security headers (`nosniff`, `DENY`, `strict-origin-when-cross-origin`), `/robots.txt`, `/sitemap.xml` | Passed | ~340ms–2s | Excludes `/admin` from sitemap/robots |
| API-02 | `/api/auth/me` unauthenticated, `/api/auth/google` direct OAuth + open-redirect protection, callback state mismatch -> `/?auth_error=invalid_state` | Passed | Included | `hd=vishnu.edu.in` verified |
| API-03 | Unauthenticated `/api/admin/resource` GET/POST and `/api/admin/registrations/export` return `401` | Passed | Included | Server auth enforcement |
| API-04 | `/api/contact` invalid JSON (`400`), validation failure (`400`), valid write -> HTTP `201` (`mode: mongodb`), cleaned up after run | Passed | ~1–1.7s | Verified directly in MongoDB Atlas |
| API-05 | `/api/memberships` invalid body (`400`), valid write -> HTTP `201` (`mode: mongodb`), duplicate roll/email -> HTTP `409`, cleaned up after run | Passed | ~330ms | Unique index constraint verified |

## 3. Playwright E2E, Responsive, SEO & Axe-Core (`npm run test:e2e` -> `tests/e2e/full-audit.spec.ts`)
| ID | Test Case | Status | Duration | Notes |
|---|---|---|---|---|
| E2E-01 | Preloader exits cleanly, header `Login` points directly to `/api/auth/google`, `/login` returns `404`, `/?auth_error=domain_not_allowed` renders dismissible banner | Passed | 1.8s | 0 console/page errors |
| E2E-02 | All 10 public routes return HTTP `200`, immediate visible `<h1>`, 0 broken visible images, `/non-existent` returns `404`, `/admin/login` has `noindex` | Passed | 7.9s | Screenshot & image checks |
| E2E-03 | 8 viewports (`320`, `375`, `390`, `430`, `768`, `1024`, `1366`, `1440`) × Light & Dark themes check horizontal overflow (`<= 1px`) + captures | Passed | 16.0s | 16 viewport runs |
| E2E-04 | Keyboard `End`/`Home` scroll, client-side validation blocks empty Contact & Join POSTs (`0` network posts), mobile drawer `Login` CTA + `Escape`, `reducedMotion: reduce` | Passed | 3.8s | Keyboard + motion parity |
| E2E-05 | `axe-core` WCAG 2.2 AA scans across `/`, `/about`, `/events`, `/gallery`, `/join`, `/contact` in Light and Dark (`12` total scans) | Passed | 20.0s | 0 critical/serious/minor violations |
| E2E-06 | Live Google Cloud OAuth consent-screen sign-in with real `@vishnu.edu.in` credentials | Blocked | — | Requires interactive Google sign-in |
