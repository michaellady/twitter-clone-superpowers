/**
 * Per-worker setup: inject the DATABASE_URL provided by globalSetup
 * into process.env so that @/lib/db picks it up when lazily initialized.
 */
import { inject } from "vitest";

const dbUrl = inject("DATABASE_URL");
if (dbUrl) {
  process.env.DATABASE_URL = dbUrl;
}
