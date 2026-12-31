import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url);

// Validate env vars at build time. jiti lets us load the .ts file here.
await jiti.import("./src/env");

/** @type {import("next").NextConfig} */
const config = {
  output: "standalone",
  // Traces from the monorepo root so the standalone output includes the
  // workspace packages Docker needs to copy alongside it.
  outputFileTracingRoot: new URL("../..", import.meta.url).pathname,
  transpilePackages: [
    "@family/api",
    "@family/db",
    "@family/ui",
    "@family/validators",
  ],
  /** Lint and typecheck run as their own tasks. */
  typescript: { ignoreBuildErrors: true },
};

export default config;
