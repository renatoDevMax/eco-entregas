import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Impede o bundler de "engolir" o driver Mongo — assim o patch de DNS do Node funciona
  serverExternalPackages: ["mongoose", "mongodb"],
};

export default nextConfig;
