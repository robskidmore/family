import { execSync } from "node:child_process";

export default function globalTeardown() {
  execSync(
    "docker compose -f ../../docker-compose.yml down --volumes --remove-orphans",
    {
      stdio: "inherit",
    },
  );
}
