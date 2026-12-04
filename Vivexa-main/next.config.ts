import type { NextConfig } from "next";

/**
 * firebase-admin must stay external on Vercel so Next does not bundle its
 * CommonJS tree. Combined with package.json "overrides" pinning jose@4.15.9,
 * this avoids ERR_REQUIRE_ESM from jwks-rsa requiring ESM-only jose@6.
 */
const nextConfig: NextConfig = {
  experimental: {
    // Disable Turbopack persistent SST cache in dev to prevent Windows .sst/.meta corruption panics.
    turbopackFileSystemCacheForDev: false,
  },
  serverExternalPackages: [
    "firebase-admin",
    "firebase-admin/app",
    "firebase-admin/auth",
    "firebase-admin/firestore",
    "@google-cloud/firestore",
    "@google-cloud/storage",
    "google-gax",
    "jwks-rsa",
    "jose",
  ],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/api/student/grade-test",
        headers: [
          {
            key: "Access-Control-Allow-Origin",
            value: "*",
          },
          {
            key: "Access-Control-Allow-Methods",
            value: "POST, OPTIONS",
          },
          {
            key: "Access-Control-Allow-Headers",
            value: "Content-Type, Authorization",
          },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
