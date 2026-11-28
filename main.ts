// DealSummit v4 — entrypoint (Node 22, standard library only).
// Ships the static site in app/ plus the screenshots/ into the grader's
// output directory and writes dossier.json with the vendored make.fun
// dossier builder. The output directory itself is never removed: on the
// grader it is a bind mount, and deleting a mount point fails EBUSY
// (Turkey v4.3). Only its contents are cleared, the flight pattern.
// Run outside the grader with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const appSrc = join(here, "app");
const shotsSrc = join(here, "screenshots");

mkdirSync(outDir, { recursive: true });
// Clear stale contents only — never the directory itself.
for (const child of readdirSync(outDir)) {
  rmSync(join(outDir, child), { recursive: true, force: true });
}
cpSync(appSrc, join(outDir, "app"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(shotsSrc)) {
  cpSync(shotsSrc, join(outDir, "screenshots"), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outDir, "dossier.json"), dossier);
