import { execSync } from "node:child_process";

import { COMPOSE } from "./compose";

export default function globalTeardown() {
  execSync(`${COMPOSE} down --volumes --remove-orphans`, {
    stdio: "inherit",
  });
}
