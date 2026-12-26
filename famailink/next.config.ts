import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: path.resolve(__dirname),
  outputFileTracingIncludes: { "/api/memories": ["./lib/media/cities.tsv.gz", "./lib/media/landmarks.tsv.gz"] },
};

export default nextConfig;
