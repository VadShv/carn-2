import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@carnage/shared", "colyseus.js"],
  reactStrictMode: true,
};

export default config;
