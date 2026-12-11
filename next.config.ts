import type { NextConfig } from "next";

/** OPERO_STATIC_EXPORT=1 builds a static, relative-path preview (out/) for sharing. */
const isExport = process.env.OPERO_STATIC_EXPORT === "1";

const turbopack: NextConfig["turbopack"] = {
  rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
};

const nextConfig: NextConfig = isExport
  ? { output: "export", images: { unoptimized: true }, assetPrefix: ".", trailingSlash: true, turbopack }
  : {
      cacheComponents: true,
      partialPrefetching: true,
      turbopack,
      // The signed-in application keeps its internal route; /app is the public address.
      async rewrites() { return [{ source: "/app", destination: "/prototype" }]; },
    };

export default nextConfig;
