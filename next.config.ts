import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: __dirname,
  
  compress: true,
  productionBrowserSourceMaps: false,
  
  compiler: {
    removeConsole: {
      exclude: ['error', 'warn']
    }
  }
};

export default nextConfig;
