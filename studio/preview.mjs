// node preview.mjs <bundle> <outDir> <seconds,comma> <comp...> : one browser, several stills, a sheet per composition
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const inputProps = process.env.PROPS ? JSON.parse(readFileSync(process.env.PROPS, "utf8")) : {};
const [bundle, out, secs, ...comps] = process.argv.slice(2), ts = secs.split(",").map(Number);
const b = await openBrowser("chrome");
await Promise.all(comps.map(async (id) => {
  const composition = await selectComposition({ serveUrl: bundle, id, inputProps, puppeteerInstance: b });
  for (const [i, t] of ts.entries()) await renderStill({ serveUrl: bundle, composition, inputProps, frame: Math.round(t * 30), scale: 0.36, output: `${out}/${id}-${i}.png`, puppeteerInstance: b });
  execFileSync("ffmpeg", ["-y", "-v", "error", ...ts.flatMap((_, i) => ["-i", `${out}/${id}-${i}.png`]), "-filter_complex", `hstack=${ts.length}`, `${out}/${id}.png`]);
}));
await b.close({ silent: true });
