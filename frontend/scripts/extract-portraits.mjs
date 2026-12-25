import { readdir, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = path.join(root, "public/assets");
const destination = path.join(root, "public/art/characters");
await mkdir(destination, { recursive: true });
const itemDestination = path.join(root, "public/art/items");
await mkdir(itemDestination, { recursive: true });

for (const file of await readdir(source)) {
  const match = /^(\d+) - .+\.png$/.exec(file);
  if (!match) continue;
  const id = Number(match[1]);
  if (id >= 35 && id <= 38) {
    await sharp(path.join(source, file))
      .extract({ left: 65, top: 200, width: 695, height: 690 })
      .webp({ quality: 85 })
      .toFile(path.join(itemDestination, `${id}.webp`));
    continue;
  }
  if (id < 1 || id > 34 || id === 13) continue;
  // The cards have separate artwork areas for heroes, bosses and monsters.
  const top = id <= 14 ? 243 : id <= 18 ? 248 : 159;
  await sharp(path.join(source, file))
    .extract({ left: 65, top, width: 695, height: 690 })
    .webp({ quality: 85 })
    .toFile(path.join(destination, `${id}.webp`));
}
