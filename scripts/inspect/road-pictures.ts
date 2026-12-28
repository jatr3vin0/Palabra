/**
 * Which paintings does every road really ask for, and are they all on its list (roadPictures in src/quest/roadart.ts)? What is not on the list comes late on a slow line and is missing without signal.
 *   bun scripts/inspect/road-pictures.ts <dir>          compares <dir>/<road 1..40>.txt (one painting a line, written by a player who walked that road)
 *   bun scripts/inspect/road-pictures.ts <dir> write    puts what is missing into src/quest/data/road-more.json
 */
import { existsSync, readFileSync, writeFileSync } from "fs";
import { roadPictures } from "../../src/quest/roadart";
const [dir, write] = process.argv.slice(2), F = new URL("../../src/quest/data/road-more.json", import.meta.url).pathname, more: Record<string, string[]> = JSON.parse(readFileSync(F, "utf8")); let open = 0;
const APP = /^(bg\/(g1|ter-meadow)|art\/(chestopen|st\d+)|road\/signs)$/; // the opening lesson, the map and the shared sheet
for (let k = 0; k < 40; k++) {
  const f = `${dir}/${k + 1}.txt`; if (!existsSync(f)) { console.log("road", k + 1, "was not walked"); open++; continue; }
  const { all, soon } = roadPictures(k), have = new Set([...all, ...soon]), miss = [...new Set(readFileSync(f, "utf8").split("\n").filter(Boolean))].filter((p) => !have.has(p) && !APP.test(p)).sort();
  if (miss.length) { open += miss.length; console.log("road", k + 1, miss.join(" ")); more[k] = [...new Set([...(more[k] ?? []), ...miss])]; }
}
if (write) writeFileSync(F, JSON.stringify(more)); console.log(open ? `${open} not on the lists${write ? " (written now)" : ""}` : "all 40 roads: every painting is on its list"); if (open && !write) process.exit(1);
