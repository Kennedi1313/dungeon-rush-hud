import { mkdir, readdir, readFile } from "node:fs/promises";
import sharp from "sharp";
import { fileURLToPath } from "node:url";

// Recreate the original portraits separately so newer artwork is never overwritten.
const source = new URL("../assets/cards/", import.meta.url);
const destination = new URL("../assets/extracted/", import.meta.url);
await mkdir(destination, { recursive: true });
const originals = new Set(await readdir(source));
for (const [category, top] of Object.entries({ heroes: 243, bosses: 248, monsters: 159, potions: 200 })) {
  const sheets = new URL("../../shared/" + category + "/", import.meta.url);
  for (const file of await readdir(sheets)) {
    if (!file.endsWith(".json")) continue;
    const { art, archived } = JSON.parse(await readFile(new URL(file, sheets), "utf8"));
    if (archived || !art) continue;
    const name = art.split("/").pop();
    const png = name.replace(/\.webp$/, ".png");
    if (!originals.has(png)) continue;
    await sharp(fileURLToPath(new URL(png, source)))
      .extract({ left: 65, top, width: 695, height: 690 })
      .webp({ quality: 85 })
      .toFile(fileURLToPath(new URL(name, destination)));
  }
}
