// Bundles the splash on its own, so that it loads beside the app and not after it.
import { build } from "rolldown";

const FILES = {
  "splash.js": "src/components/splash/play.ts",
  "splash-worker.js": "src/components/splash/worker.ts",
};

for (const [name, input] of Object.entries(FILES)) {
  await build({
    input,
    output: { file: `public/${name}`, format: "iife", minify: true },
  });
}
