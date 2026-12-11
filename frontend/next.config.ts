import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  // When switching NEXT_PUBLIC_DATA_SOURCE=api, you can optionally proxy /api/v1/*
  // to Spring Boot to keep cookies same-origin in local development:
  // async rewrites() {
  //   return [
  //     {
  //       source: "/api/v1/:path*",
  //       destination: "http://localhost:8080/api/v1/:path*",
  //     },
  //   ];
  // },
};

export default nextConfig;
