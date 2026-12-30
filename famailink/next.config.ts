import type { NextConfig } from "next";
import path from "node:path";

const faceFiles = ["./lib/media/sface/*", "./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/*"];
const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: path.resolve(__dirname),
  serverExternalPackages: ["onnxruntime-node"],
  outputFileTracingIncludes: {
    "/api/memories": ["./lib/media/cities.tsv.gz", "./lib/media/landmarks.tsv.gz", ...faceFiles],
    "/api/welcome/photos/review": faceFiles,
  },
};

export default nextConfig;
