import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * The API, as this app's server reaches it. In production set API_URL to the
 * private address (http://web.railway.internal:<port>). Read at build time:
 * redeploy after changing it.
 */
const apiUrl = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  "http://localhost:8000"
).replace(/\/+$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The Dockerfile builds with NEXT_OUTPUT=standalone: a self-contained
  // server.js with only the dependencies it uses, for a small image.
  // Everywhere else (Railway, CI, local) keeps the default build that
  // `next start` serves.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,

  // Pin the workspace root: a stray lockfile in the home directory
  // otherwise makes Turbopack take the whole home folder as the project,
  // which makes `next dev` slow to compile and prone to hanging.
  turbopack: {
    root: path.dirname(fileURLToPath(import.meta.url)),
  },

  // Browsers call /backend/... here (src/lib/backend-url.ts); this forwards
  // it to the API.
  async rewrites() {
    return [{ source: "/backend/:path*", destination: `${apiUrl}/:path*` }];
  },

  // Images are shown as they are: Next's image optimizer (/_next/image) is
  // off. `domains` is deprecated in Next 16; these hosts are the same list.
  images: {
    unoptimized: true,
    remotePatterns: [
      "centa-hr.s3.eu-west-3.amazonaws.com",
      "centa-hr.s3.amazonaws.com",
      "res.cloudinary.com",
    ].map((hostname) => ({ protocol: "https", hostname })),
  },
  httpAgentOptions: {
    keepAlive: false, // ✅ don't reuse stale TCP connections
  },

  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
    // Forwarded API calls may take a while (bulk import, payroll); the
    // default 30 seconds would cut them off.
    proxyTimeout: 300_000,
  },

  async headers() {
    return [
      {
        // matching all API routes
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Credentials", value: "true" },
          {
            key: "Access-Control-Allow-Origin",
            value: `${process.env.NEXT_PUBLIC_BACKEND_URL}`,
          },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET,OPTIONS,PATCH,DELETE,POST,PUT",
          },
          {
            key: "Access-Control-Allow-Headers",
            value:
              "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
