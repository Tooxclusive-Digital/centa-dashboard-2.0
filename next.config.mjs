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
  // Browsers call /backend/... here (src/lib/backend-url.ts); this forwards
  // it to the API.
  async rewrites() {
    return [{ source: "/backend/:path*", destination: `${apiUrl}/:path*` }];
  },

  images: {
    unoptimized: true,
    domains: [
      "centa-hr.s3.eu-west-3.amazonaws.com",
      "centa-hr.s3.amazonaws.com",
      "res.cloudinary.com",
    ], // ✅ Add your image hostname here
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

  assetPrefix:
    process.env.NODE_ENV === "development"
      ? `${process.env.NEXT_PUBLIC_CLIENT_URL}`
      : "",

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
