import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite is the local development database. It loads WASM files from disk,
  // so it must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite", "@electric-sql/pglite-pgvector"],
};

export default nextConfig;
