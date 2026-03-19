import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: ['preview-chat-f1306e92-e8ce-4c5a-ba69-326a8b41eb14.space.z.ai'],
};

export default nextConfig;
