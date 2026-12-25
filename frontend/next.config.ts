import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";
import { hostname, networkInterfaces } from "node:os";

// Next blocks development resources from unlisted origins. Phones access the
// dev server through one of this computer's LAN addresses.
const lanHosts = Object.values(networkInterfaces()).flatMap((addresses) =>
  (addresses ?? []).filter((address) => address.family === "IPv4" && !address.internal)
    .map((address) => address.address),
);

const versions: Record<string, string> = {};
for (const folder of ["art", "assets"]) {
  const dir = join(process.cwd(), "public", folder);
  for (const file of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
    if (!/\.(webp|png)$/i.test(file)) continue;
    const path = "/" + folder + "/" + file.replaceAll("\\", "/").normalize("NFC");
    versions[path] = createHash("sha256").update(readFileSync(join(dir, file))).digest("hex").slice(0, 12);
  }
}

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_ART_VERSIONS: JSON.stringify(versions),
    NEXT_PUBLIC_ART_ORIGIN: process.env.NEXT_PUBLIC_ONLINE === "true"
      ? "https://dungeon-rush-hud-art.pages.dev" : "",
  },
  reactStrictMode: true,
  devIndicators: false,
  allowedDevOrigins: ["localhost", hostname().toLowerCase(), ...lanHosts,
    ...(process.env.DUNGEON_LAN_HOST ? [process.env.DUNGEON_LAN_HOST] : [])],
  output: "export",
  trailingSlash: true,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
