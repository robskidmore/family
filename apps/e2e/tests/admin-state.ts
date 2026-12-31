/**
 * The Admin's saved session. `household.spec.ts` signs up as that Admin and
 * writes it; every later spec reuses it with `test.use({ storageState })`.
 *
 * Reusing it is not only faster: Better Auth rate-limits sign-ins per IP, and
 * one browser signing in once per spec file is enough of a burst to be refused
 * with "Too many requests".
 *
 * It lives under `test-results/`, which Playwright clears at the start of each
 * run and `.gitignore` already covers.
 */
export const ADMIN_STATE = "test-results/admin-state.json";
