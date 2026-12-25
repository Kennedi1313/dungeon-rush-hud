import type { NextConfig } from "next";
import { hostname, networkInterfaces } from "node:os";

// Next blocks development resources from unlisted origins. Phones access the
// dev server through one of this computer's LAN addresses.
const lanHosts = Object.values(networkInterfaces()).flatMap((addresses) =>
  (addresses ?? []).filter((address) => address.family === "IPv4" && !address.internal)
    .map((address) => address.address),
);

const nextConfig: NextConfig = {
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
