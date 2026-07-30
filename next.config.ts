import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  reloadOnOnline: true,
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: false,
  extendDefaultRuntimeCaching: true,
  workboxOptions: {
    disableDevLogs: true,
    runtimeCaching: [
      {
        // APIs sempre na rede — evita dados de entregas/localização desatualizados
        urlPattern: ({ url }: { url: URL }) => url.pathname.startsWith("/api/"),
        handler: "NetworkOnly",
      },
      {
        // Tiles Google mt*.google.com (satélite admin)
        urlPattern: /^https:\/\/mt[0-3]\.google\.com\/vt\/.*/i,
        handler: "CacheFirst",
        options: {
          cacheName: "google-mt-tiles",
          expiration: {
            maxEntries: 250,
            maxAgeSeconds: 60 * 60 * 24 * 7,
          },
        },
      },
    ],
  },
});

const nextConfig: NextConfig = {
  // Impede o bundler de "engolir" o driver Mongo — assim o patch de DNS do Node funciona
  serverExternalPackages: ["mongoose", "mongodb"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  // Silencia conflito webpack/turbopack no Next 16 (PWA usa plugin webpack)
  turbopack: {},
};

export default withPWA(nextConfig);
