import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["firebase-admin"],
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/course",
        destination: "/courses",
        permanent: true,
      },
      {
        source: "/admission",
        destination: "/admissions",
        permanent: true,
      },
      {
        source: "/faqs",
        destination: "/faq",
        permanent: true,
      },
      {
        source: "/location",
        destination: "/locations",
        permanent: true,
      },
      {
        source: "/certificate-verification",
        destination: "/verify",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
