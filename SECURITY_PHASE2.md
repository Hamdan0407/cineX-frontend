# Phase 2 frontend security

The Phase 2 branch is based on Phase 1; the homepage redesign in the original main worktree is excluded. Changes to App.tsx here only replace third-party QR generation with local QR generation. Ticket tokens no longer leave the browser for an external QR service.

API requests bind tokens to the configured API origin. Concurrent 401 responses share one refresh, and sign-out or user changes invalidate in-flight token reads and retries. Public requests remove bearer headers. Trailer URLs use an allowlist before iframe embedding. CSP and related response headers are configured for Vercel and nginx while preserving Clerk/Razorpay integration domains.

Verification on 2026-12-12: 14 files / 116 tests passed; production build and TypeScript checks passed; ESLint completed with 0 errors and 94 existing warnings after correcting one new test regex; npm audit reported 0 vulnerabilities across 371 dependencies. Browser verification with real Clerk/Razorpay credentials is owner-dependent. No production deployment was performed.
